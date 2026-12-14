import type { WeaponId } from '../combat/arsenal'
import { firstBarrier } from '../combat/targeting'
import type { Target } from '../combat/targeting'
import { moveOnGround } from '../world/training-ground'
import type { GroundLayout, Point } from '../world/training-ground'
import { rectangle } from '../world/blackwood/layout'
import { distance } from './catalog'
import type { HuntSite } from './catalog'

type Behavior = 'watch' | 'warning' | 'recover' | 'retreat' | 'hidden'
export interface Creature extends Target {
  readonly spawn: Point
  readonly maxHp: number
  behavior: Behavior
  time: number
}
export type Strike = WeaponId | 'melee'
const reach = 2.35
const baseHp = { fantasma: 76, vampiro: 240, lobisomem: 320, demonio: 100, wendigo: 380 }

export class HuntEncounter {
  readonly ground: GroundLayout
  readonly targets: Creature[]
  phase: 'active' | 'cleared' | 'failed' = 'active'
  prepared = false
  rescued = false
  transformed = false
  containment = 0
  channel = 0
  elapsed = 0
  message = ''
  private perception = 0
  private memory = 5
  private readonly contact: Point

  constructor(readonly site: HuntSite, world: GroundLayout) {
    const bounds = rectangle(site.start.x, site.start.z, 32, 32)
    this.ground = { bounds, obstacles: world.obstacles.filter(box =>
      box.maxX >= bounds.minX && box.minX <= bounds.maxX && box.maxZ >= bounds.minZ && box.minZ <= bounds.maxZ) }
    const hp = site.boss ? 640 : baseHp[site.species]
    this.targets = site.spawns.map(spawn => ({ ...spawn, spawn, hp, maxHp: hp, radius: 0.72, behavior: 'watch', time: 0 }))
    this.contact = { ...site.start }
  }

  within(point: Point) {
    const { minX, maxX, minZ, maxZ } = this.ground.bounds
    return point.x > minX && point.x < maxX && point.z > minZ && point.z < maxZ
  }

  visibleTargets() {
    return this.targets.filter(target => target.behavior !== 'hidden')
  }

  get objective(): string {
    switch (this.site.species) {
      case 'fantasma': return this.containment > 0
        ? 'Purifique o vínculo antes que a contenção termine.'
        : 'Contenha a manifestação junto à chave do quarto 12.'
      case 'vampiro': return this.site.victim && !this.rescued ? 'Resgate o mineiro antes de neutralizar o ninho.' : this.prepared
        ? 'Dissipe os dois vampiros com a escopeta espectral.'
        : 'Neutralize o ninho para cortar a regeneração.'
      case 'lobisomem': return this.prepared
        ? this.transformed ? 'Use a escopeta com munição de prata fictícia.' : 'Aguarde a transformação e use a escopeta.'
        : 'Pegue a munição de prata fictícia na caixa.'
      case 'demonio': return this.channel > 0
        ? 'Permaneça junto ao selo durante o banimento.'
        : this.prepared ? 'Inicie o banimento junto ao selo para salvar o hospedeiro.' : 'Ative o selo para proteger o hospedeiro.'
      case 'wendigo': return !this.rescued ? 'Resgate a vítima na clareira.'
        : this.containment > 0 ? 'Acerte o Wendigo enquanto a luz ígnea estiver ativa.' : 'Acenda a luz ígnea fictícia para expor a criatura.'
    }
  }

  action(point: Point) {
    if (this.phase !== 'active' || this.channel > 0) return undefined
    const { species, victim, device } = this.site
    if (victim && !this.rescued) return distance(point, victim) <= reach && this.clear(point, victim, distance(point, victim)) ? 'Resgatar vítima' : undefined
    if (distance(point, device) > reach || !this.clear(point, device, distance(point, device))) return undefined
    switch (species) {
      case 'fantasma': return this.containment > 0 ? 'Purificar vínculo' : 'Conter manifestação'
      case 'vampiro': return this.prepared ? undefined : 'Neutralizar ninho'
      case 'lobisomem': return this.prepared ? undefined : 'Equipar prata fictícia'
      case 'demonio': return this.prepared ? 'Iniciar banimento' : 'Ativar selo'
      case 'wendigo': return 'Acender luz ígnea'
    }
  }

  counter(point: Point, rite = 1) {
    if (!this.action(point)) return
    switch (this.site.species) {
      case 'fantasma':
        if (this.containment > 0) this.finish('Vínculo purificado. O Quarto 12 está em paz.')
        else {
          this.containment = 5 / rite
          this.targets[0]!.behavior = 'recover'
          this.targets[0]!.time = this.containment
          this.message = 'Manifestação contida. Purifique o vínculo.'
        }
        break
      case 'vampiro':
        if (this.site.victim && !this.rescued) {
          this.rescued = true
          this.message = 'O mineiro escapou. Agora procure o ninho.'
        } else {
          this.prepared = true
          this.message = 'Ninho neutralizado. A regeneração cessou.'
        }
        break
      case 'lobisomem': this.prepared = true; this.message = 'Prata fictícia equipada na escopeta da equipe.'; break
      case 'demonio':
        if (this.prepared) {
          this.channel = 2.6 * rite
          this.message = 'Banimento em curso.'
        } else {
          this.prepared = true
          this.message = 'Selo ativo. O hospedeiro está protegido.'
        }
        break
      case 'wendigo':
        if (this.rescued) {
          this.containment = 13
          this.message = 'Luz ígnea ativa. A criatura está exposta.'
        } else {
          this.rescued = true
          this.message = 'Vítima a salvo. Procure a luz ígnea.'
        }
        break
    }
  }

  hit(target: Creature, strike: Strike, amount: number) {
    if (this.phase !== 'active' || target.hp <= 0 || target.behavior === 'hidden') return false
    let strength = 1
    switch (this.site.species) {
      case 'fantasma':
        target.behavior = 'hidden'
        target.time = 1.1
        this.message = 'Disparos só dispersam a manifestação temporariamente.'
        return false
      case 'vampiro':
        if (!this.prepared) {
          target.hp = Math.max(12, target.hp - amount * 0.5)
          target.behavior = 'retreat'
          target.time = 1.8
          return true
        }
        strength = strike === 'scatter' ? 1.4 : 0.52
        break
      case 'lobisomem':
        if (!this.transformed || !this.prepared || strike !== 'scatter') {
          this.message = 'A forma transformada exige a escopeta com prata fictícia.'
          return false
        }
        strength = 1.75
        break
      case 'demonio':
        if (this.prepared) return false
        target.hp = Math.max(0, target.hp - amount)
        this.message = 'O ataque atingiu o hospedeiro. Use o selo.'
        if (target.hp === 0) {
          this.phase = 'failed'
          this.message = 'O hospedeiro caiu. Recomece a caçada para tentar salvá-lo.'
        }
        return false
      case 'wendigo':
        if (!this.rescued || this.containment === 0) {
          this.message = 'A criatura se esquiva. Resgate a vítima e use a luz ígnea.'
          return false
        }
        strength = strike === 'scatter' ? 1.5 : 0.75
        break
    }
    const half = target.maxHp / 2
    if (this.site.boss && target.hp > half && target.hp - amount * strength <= half) {
      target.hp = half
      this.containment = 0
      target.behavior = 'retreat'
      target.time = 2
      this.message = 'O gelo apagou a luz. Reacenda o foco para romper a segunda camada.'
      return true
    }
    target.hp = Math.max(0, target.hp - amount * strength)
    if (this.targets.every(creature => creature.hp <= 0)) this.finish('Caçada concluída.')
    return true
  }

  private finish(message: string) {
    this.phase = 'cleared'
    this.message = message
  }

  private clear(origin: Point, point: Point, gap: number) {
    return gap < 0.001 || firstBarrier(origin, { x: (point.x - origin.x) / gap, z: (point.z - origin.z) / gap }, this.ground.obstacles, gap) >= gap
  }

  step(dt: number, point: Point, damage: (amount: number) => void, blocked?: (point: Point) => boolean,
    visibility = 1, night = false, crouched = false, noise = 0) {
    if (this.phase !== 'active') return
    this.elapsed += dt
    this.containment = Math.max(0, this.containment - dt)
    const species = this.site.species
    const nocturnal = night && (species === 'vampiro' || species === 'wendigo')
    if (species === 'lobisomem' && this.elapsed >= 4) this.transformed = true
    if (this.channel > 0) {
      if (distance(point, this.site.device) > reach) {
        this.channel = 0
        this.message = 'Banimento interrompido. Volte ao selo para tentar novamente.'
      } else if ((this.channel = Math.max(0, this.channel - dt)) === 0) {
        this.finish('Entidade banida. Hospedeiro resgatado.')
        return
      }
    }

    // Percepção em cadência própria. Movimento, janelas de ataque e interações seguem o tick fixo.
    this.memory = Math.max(0, this.memory - dt)
    this.perception -= dt
    if (this.perception <= 0) {
      this.perception = 0.10
      const sight = (19 * (0.72 + visibility * 0.28) + (nocturnal ? 2.5 : 0)) * (crouched ? .58 : 1)
      if (this.targets.some(target => {
        const gap = distance(target, point)
        if (target.hp <= 0) return false
        const clear = this.clear(target, point, gap)
        return (clear && gap < sight) || gap < noise * (clear ? 1 : .48)
      })) {
        this.memory = 5
        this.contact.x = point.x
        this.contact.z = point.z
      }
    }
    for (const [index, target] of this.targets.entries()) {
      if (target.hp <= 0) continue
      target.time = Math.max(0, target.time - dt)
      const gap = distance(target, point)
      if (target.behavior === 'warning') {
        if (target.time > 0) continue
        target.behavior = species === 'wendigo' ? 'retreat' : 'recover'
        target.time = species === 'wendigo' ? 1.5 : 0.8
        const attackReach = species === 'demonio' ? 5.2 : species === 'fantasma' ? 3.8 : 2.65
        if (gap <= attackReach && this.clear(target, point, gap)) {
          const base = species === 'lobisomem' && this.transformed ? 22 : 15
          damage(Math.round(base * (this.site.threat ?? 1)))
        }
        continue
      }
      if (target.behavior === 'hidden' || target.behavior === 'recover') {
        if (target.time > 0) continue
        target.behavior = 'watch'
      }
      if (species === 'vampiro' && !this.prepared && distance(target, this.site.device) < 4) {
        target.hp = Math.min(target.maxHp, target.hp + 48 * dt)
      }
      if (species === 'fantasma' && this.containment > 0 || species === 'demonio' && this.channel > 0) continue
      if (species === 'fantasma' && Math.floor(this.elapsed) % 7 === 5) {
        target.behavior = 'hidden'
        target.time = 1.2
        continue
      }
      if (target.behavior === 'retreat' && target.time <= 0) target.behavior = 'watch'
      if (target.behavior === 'watch') {
        const warningRange = species === 'demonio' ? 4.5 : species === 'fantasma' ? 3.1 : species === 'wendigo' ? 2.3 : 1.75
        if (gap <= warningRange && this.clear(target, point, gap)) {
          target.behavior = 'warning'
          target.time = species === 'wendigo' ? 0.75 : 0.65
          continue
        }
      }
      if (species === 'demonio') continue
      let destination = this.memory > 0 ? this.contact : target.spawn
      if (species === 'fantasma') {
        const anchor = this.site.device
        destination = {
          x: anchor.x + Math.sin(this.elapsed * 0.8) * 3,
          z: anchor.z + 3 + Math.cos(this.elapsed * 0.8) * 2,
        }
      } else if (target.behavior === 'retreat') {
        destination = species === 'vampiro' ? this.site.device : target.spawn
      }
      const flank = this.memory > 0 && species === 'vampiro' && target.behavior === 'watch' && gap > 5 ? (index === 0 ? -1 : 1) * 2.6 : 0
      const x = destination.x + flank - target.x
      const z = destination.z - target.z
      const length = Math.hypot(x, z)
      if (length < 0.1) continue
      const speed = species === 'lobisomem' ? this.transformed ? 4.1 : 1.8 : species === 'wendigo' ? 4.45 : species === 'fantasma' ? 1.6 : 3.2
      const step = Math.min(length, dt * speed * (nocturnal && target.behavior === 'watch' ? 1.06 : 1))
      moveOnGround(target, { x: x / length * step, z: z / length * step }, target.radius, blocked, this.ground)
    }
  }
}

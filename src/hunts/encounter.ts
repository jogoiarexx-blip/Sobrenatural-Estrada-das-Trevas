import type { WeaponId } from '../combat/arsenal'
import { firstBarrier } from '../combat/targeting'
import type { Target } from '../combat/targeting'
import { isGroundFree, moveOnGround } from '../world/training-ground'
import type { GroundLayout, Point } from '../world/training-ground'
import { localPath } from '../ai/local-navigation'
import { rectangle } from '../world/blackwood/layout'
import { distance } from './catalog'
import type { HuntSite } from './catalog'

type Behavior = 'rush' | 'echo' | 'watch' | 'warning' | 'recover' | 'retreat' | 'hidden'
export interface Creature extends Target {
  readonly spawn: Point
  readonly aim: Point
  cooldown: number
  readonly maxHp: number
  behavior: Behavior
  time: number
}
export type HuntImpact = (origin: Point, center: Point, radius: number, amount: number) => boolean
export type Strike = WeaponId | 'melee'
export const curseRadius = 1.9
export const rushRadius = 1.25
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
  private readonly detours = new Map<Creature, { waypoints: Point[]; goal: Point; retryAt: number }>()
  private readonly staggered = new Map<Creature, number>()
  private pursuer = 0
  private flank = 1
  private nextPhase = 3.8
  private perception = 0
  private memory = 5
  private readonly contact: Point

  constructor(readonly site: HuntSite, world: GroundLayout) {
    const bounds = rectangle(site.start.x, site.start.z, 32, 32)
    this.ground = { bounds, obstacles: world.obstacles.filter(box =>
      box.maxX >= bounds.minX && box.minX <= bounds.maxX && box.maxZ >= bounds.minZ && box.minZ <= bounds.maxZ) }
    const hp = site.boss ? 640 : baseHp[site.species]
    this.targets = site.spawns.map(spawn => ({ ...spawn, spawn, aim: { ...spawn }, cooldown: 0, hp, maxHp: hp, radius: 0.72, behavior: 'watch', time: 0 }))
    this.contact = { ...site.start }
  }

  within(point: Point) {
    const { minX, maxX, minZ, maxZ } = this.ground.bounds
    return point.x > minX && point.x < maxX && point.z > minZ && point.z < maxZ
  }

  visibleTargets() {
    return this.targets.filter(target => target.behavior !== 'hidden')
  }

  guarding(target: Creature) {
    return this.site.species === 'vampiro' && !this.prepared && target !== this.targets[this.pursuer] &&
      this.targets[this.pursuer]!.hp > 0 && target.behavior === 'watch'
  }

  get alert() {
    const first = this.targets[0]!
    if (this.phase !== 'active') return ''
    switch (this.site.species) {
      case 'fantasma':
        if (this.containment > 0) return ''
        if (first.behavior === 'hidden') return 'Geada • A aparição vai voltar no círculo azul.'
        return first.behavior === 'warning' ? 'Frio súbito • Afaste-se da aparição.' : ''
      case 'demonio':
        return first.behavior === 'warning' ? 'Maldição • Saia do círculo violeta.' : ''
      case 'vampiro':
        if (this.targets.some(t => t.hp > 0 && t.behavior === 'warning')) return 'Bote • Abra distância.'
        if (!this.prepared && this.targets.some(t => t.behavior === 'retreat')) return 'Revezamento • Um recua para o ninho.'
        return this.prepared ? '' : 'Um vigia o ninho. O outro está à solta.'
      case 'lobisomem':
        if (first.behavior === 'rush' || (first.behavior === 'warning' && this.transformed)) return 'Investida • Saia da faixa âmbar.'
        if (!this.transformed) return 'O corpo se curva. A transformação se aproxima.'
        return first.behavior === 'recover' ? 'A criatura perdeu o equilíbrio.' : ''
      case 'wendigo':
        if (first.behavior === 'echo') return 'Voz imitada • “Aqui… me ajude.” Observe o outro lado.'
        if (first.behavior === 'warning') return 'Emboscada • Afaste-se antes do salto.'
        return first.behavior === 'retreat' ? 'Recuou para a mata.' : ''
    }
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
          const host = this.targets[0]!
          host.behavior = 'watch'
          host.time = 0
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
          const creature = this.targets[0]!
          if (creature.behavior === 'echo') creature.behavior = 'watch'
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
        if (this.containment > 0) return false
        this.fade(target)
        this.message = 'Disparos só dispersam a manifestação temporariamente.'
        return false
      case 'vampiro':
        if (!this.prepared) {
          target.hp = Math.max(12, target.hp - amount * 0.5)
          this.relay(target)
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

  canInterrupt(target: Creature) {
    return !this.site.boss &&
        (this.site.species === 'vampiro' || this.site.species === 'wendigo') &&
        target.behavior === 'warning' && target.time > .18 &&
        (this.staggered.get(target) ?? 0) <= this.elapsed
  }

  supportHit(target: Creature, strike: Strike, amount: number) {
    const hp = target.hp
    const hit = this.hit(target, strike, amount)
    if (hit && target.hp < hp && target.hp > 0 && this.canInterrupt(target)) {
      this.staggered.set(target, this.elapsed + 6)
      target.behavior = 'recover'
      target.time = .6
      this.message = 'O apoio interrompeu o ataque da criatura.'
    }
    return hit
  }

  private finish(message: string) {
    this.phase = 'cleared'
    this.message = message
  }

  private clear(origin: Point, point: Point, gap: number) {
    return gap < 0.001 || firstBarrier(origin, { x: (point.x - origin.x) / gap, z: (point.z - origin.z) / gap }, this.ground.obstacles, gap) >= gap
  }

  private relay(target: Creature) {
    target.behavior = 'retreat'
    target.time = 2.8
    const other = this.targets.findIndex(t => t !== target && t.hp > 0)
    if (other >= 0) this.pursuer = other
  }

  private fade(target: Creature) {
    this.flank *= -1
    const { x, z } = this.site.device
    const marker = { x: x + this.flank * 2.4, z: z + 2 }
    Object.assign(target.aim, isGroundFree(marker, target.radius, this.ground) ? marker : target.spawn)
    target.behavior = 'hidden'
    target.time = 1.25
    this.nextPhase = this.elapsed + 6
  }

  private rush(target: Creature, point: Point, dt: number, damage: (amount: number) => void,
    blocked?: (point: Point) => boolean, impact?: HuntImpact) {
    const gap = distance(target, target.aim)
    const step = Math.min(gap, dt * 12)
    const x = target.x, z = target.z
    if (gap > .001) moveOnGround(target, {
      x: (target.aim.x-x) * step/gap, z: (target.aim.z-z) * step/gap,
    }, target.radius, blocked, this.ground)
    const contact = distance(target, point)
    const struck = contact <= rushRadius && this.clear(target, point, contact)
    const amount = Math.round(22 * (this.site.threat ?? 1))
    const allyStruck = impact?.(target, target, rushRadius, amount)
    if (struck) damage(amount)
    // A charge ends at the first obstruction. Do not slide along walls or turn after the player.
    if (struck || allyStruck || gap <= step + .001 || Math.hypot(target.x-x,target.z-z) < step - .0001 || target.time <= 0) {
      target.behavior = 'recover'
      target.time = struck || allyStruck ? 1 : 1.65
    }
  }

  // Ordinary pursuit may route around solid scenery; announced charges never use this.
  private travel(target: Creature, goal: Point, step: number, blocked?: (point: Point) => boolean) {
    let route = this.detours.get(target)
    if (route && distance(route.goal, goal) > 2) {
      this.detours.delete(target)
      route = undefined
    }
    while (route?.waypoints.length && distance(target, route.waypoints[0]!) < .08) route.waypoints.shift()
    const waypoint = route?.waypoints[0] ?? goal
    const gap = distance(target, waypoint)
    if (gap < .001) return
    const length = Math.min(step, gap)
    const x = target.x, z = target.z
    moveOnGround(target, { x: (waypoint.x-x)*length/gap, z: (waypoint.z-z)*length/gap }, target.radius, blocked, this.ground)
    if (Math.hypot(target.x-x, target.z-z) < length*.65 && (!route || route.retryAt <= this.elapsed)) {
      this.detours.set(target, {
        waypoints: localPath(target, goal, this.ground, undefined, target.radius),
        goal: { ...goal }, retryAt: this.elapsed+.6,
      })
    }
  }

  step(dt: number, point: Point, damage: (amount: number) => void, blocked?: (point: Point) => boolean,
    visibility = 1, night = false, crouched = false, noise = 0, impact?: HuntImpact) {
    if (this.phase !== 'active') return
    this.elapsed += dt
    this.containment = Math.max(0, this.containment - dt)
    const species = this.site.species
    const nocturnal = night && (species === 'vampiro' || species === 'wendigo')
    if (species === 'lobisomem' && !this.transformed && this.elapsed >= 4) {
      this.transformed = true
      this.targets[0]!.behavior = 'watch'
    }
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
      target.cooldown = Math.max(0, target.cooldown - dt)
      const gap = distance(target, point)
      if ((species === 'fantasma' && this.containment > 0) || (species === 'demonio' && this.channel > 0)) continue
      if (target.behavior !== 'watch' && target.behavior !== 'retreat' && target.behavior !== 'echo') this.detours.delete(target)
      if (target.behavior === 'rush') {
        this.rush(target, point, dt, damage, blocked, impact)
        continue
      }
      if (target.behavior === 'warning') {
        if (target.time > 0) continue
        if (this.transformed) {
          target.behavior = 'rush'
          target.time = 1
          continue
        }
        if (species === 'vampiro' && !this.prepared) this.relay(target)
        else {
          target.behavior = species === 'wendigo' ? 'retreat' : 'recover'
          target.time = species === 'wendigo' ? 1.5 : species === 'demonio' ? 1.7 : .8
        }
        const inside = species === 'demonio' ? distance(point, target.aim) <= curseRadius :
          gap <= (species === 'fantasma' ? 3.8 : 2.65)
        const amount = Math.round(15 * (this.site.threat ?? 1))
        impact?.(target, species === 'demonio' ? target.aim : target,
          species === 'demonio' ? curseRadius : species === 'fantasma' ? 3.8 : 2.65, amount)
        if (inside && this.clear(target, point, gap)) damage(amount)
        continue
      }
      if (target.behavior === 'hidden') {
        if (target.time > 0) continue
        if (!blocked?.(target.aim)) {
          target.x = target.aim.x
          target.z = target.aim.z
        }
        target.behavior = 'watch'
        continue
      }
      if (target.behavior === 'recover') {
        if (target.time > 0) continue
        target.behavior = 'watch'
      }
      if (species === 'vampiro' && !this.prepared && distance(target, this.site.device) < 4) {
        target.hp = Math.min(target.maxHp, target.hp + 48 * dt)
      }
      if (species === 'fantasma' && this.elapsed >= this.nextPhase) {
        this.fade(target)
        continue
      }
      if ((target.behavior === 'retreat' || target.behavior === 'echo') && target.time <= 0) target.behavior = 'watch'
      const guard = this.guarding(target)
      if (target.behavior === 'watch') {
        const warningRange = this.transformed ? 8.5 : species === 'demonio' ? 7 : species === 'fantasma' ? 3.1 :
          species === 'wendigo' ? 2.3 : 1.75
        if (gap <= warningRange && this.clear(target, point, gap)) {
          target.behavior = 'warning'
          target.time = this.transformed ? .92 : species === 'demonio' ? 1.35 : species === 'wendigo' ? .75 : .65
          target.aim.x = point.x
          target.aim.z = point.z
          continue
        }
        if (species === 'wendigo' && !this.containment && !target.cooldown && this.memory > 0 && gap > 4) {
          this.flank *= -1
          target.behavior = 'echo'
          target.time = 1.15
          target.cooldown = this.site.boss ? 3.8 : 5.4
          target.aim.x = this.contact.x + this.flank * 4.5
          target.aim.z = this.contact.z
        }
      }
      if (species === 'demonio') continue
      let destination = this.memory > 0 ? this.contact : target.spawn
      if (species === 'fantasma') {
        const anchor = this.site.device
        destination = { x: anchor.x + Math.sin(this.elapsed * .8) * 3, z: anchor.z + 3 + Math.cos(this.elapsed * .8) * 2 }
      } else if (target.behavior === 'retreat') {
        destination = species === 'vampiro' ? this.site.device : target.spawn
      } else if (target.behavior === 'echo') {
        destination = target.aim
      } else if (guard && distance(destination, this.site.device) > 4) {
        destination = this.site.device
      }
      const flank = this.memory > 0 && species === 'vampiro' && !guard && target.behavior === 'watch' && gap > 5 ?
        (index === 0 ? -1 : 1) * 2.6 : 0
      const x = destination.x + flank - target.x
      const z = destination.z - target.z
      const length = Math.hypot(x, z)
      if (length < .1) continue
      const speed = species === 'lobisomem' ? this.transformed ? 4.1 : 1.8 : species === 'wendigo' ? 4.45 :
        species === 'fantasma' ? 1.6 : 3.2
      const step = Math.min(length, dt * speed * (nocturnal && (target.behavior === 'watch' || target.behavior === 'echo') ? 1.06 : 1))
      this.travel(target, { x: destination.x + flank, z: destination.z }, step, blocked)
    }
  }
}

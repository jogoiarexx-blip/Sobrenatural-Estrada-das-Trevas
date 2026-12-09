import type { Scene } from 'three'
import { Arsenal, weapons } from '../combat/arsenal'
import { Encounter, inPractice } from '../combat/encounter'
import { Maneuvers, dodgeTime, meleeTime } from '../combat/maneuvers'
import { createPracticeView } from '../combat/practice-view'
import { facing, targetAhead } from '../combat/targeting'
import type { CombatPose } from '../combat/combat-clips'
import { hunterIds } from '../characters/exploration'
import type { Exploration, HunterId } from '../characters/exploration'
import { createCombatHud } from '../ui/combat-hud'
import type { createExplorationInput } from '../ui/exploration-input'
import type { GroundLayout, Point } from '../world/training-ground'
import type { SceneResources } from '../world/scene-resources'

type Motion = ReturnType<ReturnType<typeof createExplorationInput>['read']>

interface CombatWorld {
  ground: GroundLayout
  usable(): boolean
  canHandoff(id: HunterId): boolean
  handoff(id: HunterId): void
  focus(): void
}

export function createCombatMode(scene: Scene, assets: SceneResources, exploration: Exploration, world: CombatWorld, signal: AbortSignal) {
  const arena = new Encounter(world.ground)
  const inventory = new Arsenal()
  const maneuvers = new Maneuvers()
  const sprites = createPracticeView(scene, assets)
  const ui = createCombatHud()
  const snapshot = new Map<HunterId, number>()
  let shot = 0
  let mark = 0
  let aiming = false
  let pendingMelee: { id: HunterId; delay: number } | undefined
  let prior: Pick<Motion, 'dodge' | 'melee' | 'reload' | 'fire' | 'cycleWeapon'> =
    { dodge: false, melee: false, reload: false, fire: false, cycleWeapon: false }

  function engaged() { return arena.phase === 'active' }

  function canStart() {
    return world.usable() && inPractice(exploration.hunter.position) && exploration.hunter.hp > 0
  }

  function close(phase: 'idle' | 'failed', message: string) {
    arena.end(phase)
    aiming = false
    pendingMelee = undefined
    snapshot.forEach((hp, id) => { exploration.states[id].hp = hp })
    snapshot.clear()
    ui.announce(message)
  }

  ui.action.addEventListener('click', () => {
    if (!world.usable()) return
    if (engaged()) {
      close('idle', 'Treino encerrado.')
    } else if (canStart()) {
      snapshot.clear()
      for (const id of hunterIds) snapshot.set(id, exploration.states[id].hp)
      inventory.reset()
      maneuvers.reset()
      arena.start()
      shot = mark = 0
      ui.announce('Enfrente os dois ecos de treino.')
    }
    world.focus()
  }, { signal })

  function damage(id: HunterId, amount: number) {
    if (maneuvers.state(id).dodge > 0 || exploration.states[id].hp <= 0) return
    exploration.damage(id, amount)
    ui.announce('O eco acertou o caçador.')
  }

  return {
    engaged,
    get aiming() { return aiming },
    canSwitch() {
      const { position } = exploration.hunter
      return !engaged() || !arena.targets.some(echo => echo.phase === 'warning' &&
        Math.hypot(echo.x - position.x, echo.z - position.z) < 2.35)
    },
    switching(previous: HunterId) {
      inventory.interrupt(previous)
      pendingMelee = undefined
      aiming = false
      shot = mark = 0
    },
    prepare(motion: Motion, dt: number, allowActions: boolean): Point | undefined {
      inventory.update(dt)
      maneuvers.update(dt)
      shot = Math.max(0, shot - dt)
      mark = Math.max(0, mark - dt)
      if (pendingMelee) pendingMelee.delay -= dt
      aiming = engaged() && allowActions && motion.aim && maneuvers.state(exploration.activeId).dodge === 0
      const id = exploration.activeId
      if (engaged() && allowActions && motion.dodge && !prior.dodge) {
        const magnitude = Math.hypot(motion.right, motion.forward)
        const forward = facing(exploration.yaw)
        const direction = magnitude > 0.15 ? {
          x: (motion.right * -forward.z + motion.forward * forward.x) / magnitude,
          z: (motion.right * forward.x + motion.forward * forward.z) / magnitude,
        } : forward
        if (maneuvers.dodge(id, direction)) {
          inventory.interrupt(id)
          aiming = false
        }
      }
      const state = maneuvers.state(id)
      if (engaged() && state.dodge > 0) {
        return { x: state.direction.x * 8.0 * dt, z: state.direction.z * 8.0 * dt }
      }
    },
    actions(motion: Motion, dt: number, allowActions: boolean, blocked: (point: Point) => boolean) {
      const id = exploration.activeId
      const { position } = exploration.hunter
      if (engaged() && !inPractice(position)) close('idle', 'Você saiu da área de treino.')
      if (engaged()) {
        if (pendingMelee && pendingMelee.delay <= 0) {
          if (allowActions && pendingMelee.id === id) {
            const hit = targetAhead(position, exploration.yaw, arena.targets, world.ground.obstacles, 1.75, 0.23)
            if (hit) {
              arena.hit(hit, 30)
              mark = 0.19
            }
          }
          pendingMelee = undefined
        }
        const state = maneuvers.state(id)
        if (allowActions && state.dodge === 0 && state.attack === 0) {
          if (motion.weapon || (motion.cycleWeapon && !prior.cycleWeapon)) {
            inventory.equip(id, motion.weapon ?? (inventory.state(id).equipped === 'pulse' ? 'scatter' : 'pulse'))
          }
          if (motion.reload && !prior.reload) inventory.beginReload(id)
          if (motion.melee && !prior.melee && maneuvers.melee(id)) {
            inventory.interrupt(id)
            pendingMelee = { id, delay: 0.19 }
          } else if (motion.fire && aiming) {
            const kit = inventory.state(id)
            const weapon = weapons[kit.equipped]
            const result = inventory.fire(id)
            if (result === 'empty' && !prior.fire) ui.announce('Carregador vazio. Use T para recarregar.')
            if (result === 'fired') {
              shot = 0.17
              const hit = targetAhead(position, exploration.yaw, arena.targets, world.ground.obstacles, weapon.reach, weapon.assist)
              if (hit) {
                arena.hit(hit, weapon.damage)
                mark = 0.19
              }
            }
          }
        }
      }
      arena.step(dt, position, amount => damage(id, amount), blocked)
      if (arena.phase === 'cleared' && snapshot.size) {
        snapshot.clear()
        aiming = false
        ui.announce('Treino concluído. Os dois ecos foram dissipados.')
      }
      if (engaged() && exploration.states[id].hp <= 0) {
        const next = hunterIds.find(other => other !== id && exploration.states[other].hp > 0 &&
          inPractice(exploration.states[other].position) && world.canHandoff(other))
        if (next) world.handoff(next)
        else close('failed', 'Equipe incapacitada. Os PV anteriores ao treino foram restaurados.')
      }
      prior = motion
    },
    pose(): CombatPose | undefined {
      if (!engaged()) return
      const id = exploration.activeId
      const state = maneuvers.state(id)
      const kit = inventory.state(id)
      if (state.dodge > 0) return { clip: 'dodge', progress: 1 - state.dodge / dodgeTime }
      if (state.attack > 0) return { clip: 'melee', progress: 1 - state.attack / meleeTime }
      if (kit.reload > 0) return { clip: 'reload', progress: 1 - kit.reload / weapons[kit.equipped].reload, weapon: kit.equipped }
      if (shot > 0) return { clip: 'fire', progress: 1 - shot / 0.17, weapon: kit.equipped }
      if (aiming) return { clip: 'aim', progress: 0, weapon: kit.equipped }
    },
    render(now: number) { sprites.update(arena, now) },
    update(metrics: HTMLElement) {
      const id = exploration.activeId
      const kit = inventory.state(id)
      const load = kit.loads[kit.equipped]
      const name = weapons[kit.equipped].name
      ui.update({
        active: engaged(), aim: aiming, hit: mark > 0,
        available: engaged() ? world.usable() : canStart(),
        ammo: engaged() ? `${name} · ${load.rounds} / ${load.reserve}${kit.reload > 0 ? ' · Recarregando' : ''}` : '',
        targets: arena.targets.filter(echo => echo.hp > 0).length,
        energy: Math.floor(maneuvers.state(id).energy),
      })
      metrics.dataset.combat = arena.phase
      metrics.dataset.ammo = String(load.rounds)
      metrics.dataset.reserve = String(load.reserve)
      metrics.dataset.echoHp = arena.targets.map(echo => echo.hp).join(',')
      metrics.dataset.dodge = String(maneuvers.state(id).dodge > 0)
      metrics.dataset.echoes = arena.targets.map(echo => `${echo.x.toFixed(2)},${echo.z.toFixed(2)},${echo.hp}`).join(';')
      metrics.dataset.aim = String(aiming)
      metrics.dataset.energy = String(Math.floor(maneuvers.state(id).energy))
    },
    dispose() { sprites.dispose() },
  }
}

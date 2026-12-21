import { coverPosition, coverTarget, coverWeapon } from '../ai/field-support'
import type { FieldTask, Order } from '../ai/companions'
import { combatBenefits } from '../progression/progression'
import type { HuntActivity, HuntUse } from '../progression/progression'
import type { createCampaignMode } from './campaign-mode'
import type { Scene } from 'three'
import { Arsenal, weapons } from '../combat/arsenal'
import { Encounter, inPractice } from '../combat/encounter'
import { Maneuvers, dodgeTime, meleeTime, meleeImpact } from '../combat/maneuvers'
import { createPracticeView } from '../combat/practice-view'
import { createHuntMode } from './hunt-mode'
import type { Strike } from '../hunts/encounter'
import { facing, targetAhead } from '../combat/targeting'
import type { CombatPose } from '../combat/combat-clips'
import { cue } from '../audio/effects'
import { transmit } from '../ui/dispatch'
import type { Crew } from '../missions/crews'
import { hunterIds } from '../characters/exploration'
import type { Exploration, HunterId } from '../characters/exploration'
import { createCombatHud } from '../ui/combat-hud'
import type { createExplorationInput } from '../ui/exploration-input'
import type { GroundLayout, Point } from '../world/training-ground'
import type { SceneResources } from '../world/scene-resources'

type Motion = ReturnType<ReturnType<typeof createExplorationInput>['read']>

interface CombatWorld {
  ground: GroundLayout
  environment: { readonly visibility: number; readonly period: string }
  usable(): boolean
  crew():Crew
  assisting(id:HunterId):boolean
  present(): Partial<Record<HunterId, Point>>
  canHandoff(id: HunterId): boolean
  handoff(id: HunterId): void
  inView(figure: Point & { radius: number }): boolean
  ghostReady(): boolean
  focus(): void
}

export function createCombatMode(scene: Scene, assets: SceneResources, exploration: Exploration, world: CombatWorld, signal: AbortSignal, campaign: ReturnType<typeof createCampaignMode>) {
  const arena = new Encounter(world.ground)
  const hunts = createHuntMode(scene, assets, world.ground, campaign, world)
  let protectedOnce = false
  const inventory = new Arsenal()
  const maneuvers = new Maneuvers()
  const sprites = createPracticeView(scene, assets)
  const ui = createCombatHud()
  const snapshot = new Map<HunterId, number>()
  const loadouts = new Map<HunterId, ReturnType<typeof combatBenefits>>()
  const preparations = new Set<string>()
  let uses: HuntActivity['uses'] = {}
  const support = new Map<HunterId, { cooldown: number; shot: number }>()
  const supportPoses = new Map<HunterId, CombatPose>()
  let shot = 0
  let mark = 0
  let aiming = false
  let pendingMelee: { id: HunterId; delay: number } | undefined
  let prior: Pick<Motion, 'dodge' | 'melee' | 'reload' | 'fire' | 'cycleWeapon'> =
    { dodge: false, melee: false, reload: false, fire: false, cycleWeapon: false }

  function practice() { return arena.phase === 'active' }
  function engaged() { return practice() || !!hunts.encounter }
  function inArena(position: Point) { return hunts.encounter?.within(position) ?? inPractice(position) }

  function resetEncounter() {
    snapshot.clear()
    for (const id of hunterIds) snapshot.set(id, exploration.states[id].hp)
    loadouts.clear()
    preparations.clear()
    uses = {}
    const hunt = hunts.encounter
    if (hunt) for (const id of hunterIds) {
      loadouts.set(id, combatBenefits(campaign.state.progression, id, hunt.site.species))
    }
    support.clear()
    supportPoses.clear()
    inventory.reset()
    maneuvers.reset()
    shot = mark = 0
    pendingMelee = undefined
  }

  function finishHunt(message?: string, restore = true) {
    const result = message ?? hunts.encounter?.message ?? ''
    hunts.end(message, { lead: exploration.activeId, uses })
    if (restore) snapshot.forEach((hp, id) => { exploration.states[id].hp = hp })
    snapshot.clear()
    aiming = false
    pendingMelee = undefined
    ui.announce(result)
  }

  function markUse(id: HunterId, skill: HuntUse) {
    const hunter = uses[id] ??= {}
    hunter[skill] = Math.min(6, (hunter[skill] ?? 0) + 1)
  }

  function interactHunt() {
    if (!world.usable() || practice() || exploration.hunter.hp <= 0) return
    const id = exploration.activeId
    const preparation = hunts.encounter?.action(exploration.hunter.position)
    if (preparation && !preparations.has(preparation)) {
      preparations.add(preparation)
      markUse(id, 'occult')
    }
    if (hunts.interact(exploration.hunter.position, world.ghostReady(), id, loadouts.get(id)?.rite)) {
      resetEncounter()
      protectedOnce = false
      if (hunts.encounter) cue(hunts.encounter.site.species)
      ui.announce('')
    }
    world.focus()
  }

  function attack(strike: Strike, amount: number, range: number, assist: number) {
    const { position } = exploration.hunter
    const hunt = hunts.encounter
    const visible = aiming ? world.inView : undefined
    if (hunt) {
      const target = targetAhead(position, exploration.yaw, hunt.visibleTargets(), hunt.ground.obstacles, range, assist, visible)
      if (target) {
        const hp = target.hp
        const id = exploration.activeId
        if (hunt.hit(target, strike, amount * (loadouts.get(id)?.[strike] ?? 1))) {
          mark = 0.19
          if (target.hp < hp) markUse(id, strike)
        }
      }
      return
    }
    const target = targetAhead(position, exploration.yaw, arena.targets, world.ground.obstacles, range, assist, visible)
    if (!target) return
    arena.hit(target, amount)
    mark = 0.19
  }

  hunts.action.addEventListener('click', interactHunt, { signal })
  hunts.stop.addEventListener('click', () => {
    if (!world.usable() || !hunts.encounter) return
    finishHunt('Caçada interrompida. Você pode tentar novamente.')
    world.focus()
  }, { signal })

  function canStart(usable = world.usable()) {
    return usable && inPractice(exploration.hunter.position) && exploration.hunter.hp > 0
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
    if (!world.usable() || hunts.encounter) return
    if (practice()) {
      close('idle', 'Treino encerrado.')
    } else if (canStart()) {
      resetEncounter()
      arena.start()
      ui.announce('Enfrente os dois ecos de treino.')
    }
    world.focus()
  }, { signal })

  function damage(id: HunterId, amount: number) {
    if (maneuvers.state(id).dodge > 0) {
      if (hunts.encounter) markUse(id, 'stamina')
      return
    }
    if (exploration.states[id].hp <= 0) return
    if (hunts.encounter && !protectedOnce && world.assisting('jim')) {
      protectedOnce = true
      amount = Math.ceil(amount / 2)
      transmit('Jim','Eu te cubro! Primeiro impacto reduzido à metade.')
    }
    cue('hurt')
    exploration.damage(id, amount)
    ui.announce(hunts.encounter ? 'A criatura acertou o caçador.' : 'O eco acertou o caçador.')
  }

  return {
    engaged,
    fieldTask(id: HunterId, order: Order): FieldTask | undefined {
      if (!world.usable() || practice() || exploration.hunter.hp <= 0) return
      const member = exploration.states[id]
      const leader = exploration.hunter.position
      if (order === 'investigate') return hunts.investigate(leader, member.position, id)
      const hunt = hunts.encounter
      if (order !== 'cover' || !hunt || !world.assisting(id) || !hunt.within(member.position)) return
      const weapon = coverWeapon(hunt)
      if (!weapon) return
      const allies = Object.entries(world.present()).filter(([other]) => other !== id).map(([, point]) => point)
      const range = Math.min(14, weapons[weapon].reach)
      const target = coverTarget(hunt, member.position, allies, range)
      if (!target) {
        const point = coverPosition(hunt, leader, member.position, allies, range)
        return point && { point, speed: 5.4, reach: .3, activity: 'Buscando linha de visão' }
      }
      const timing = support.get(id) ?? { cooldown: 0, shot: 0 }
      support.set(id, timing)
      inventory.equip(id, weapon)
      const kit = inventory.state(id)
      exploration.place(id, member.position, Math.atan2(target.x - member.position.x, target.z - member.position.z))
      if (timing.cooldown === 0) {
        if (!kit.loads[weapon].rounds) {
          if (inventory.beginReload(id)) cue('reload', 0, .25)
        } else if (inventory.fire(id) === 'fired') {
          timing.cooldown = 1.8
          timing.shot = .17
          const hp = target.hp
          if (hunt.hit(target, weapon, 8) && target.hp < hp) markUse(id, weapon)
          cue(weapon, 0, .32)
        }
      }
      if (kit.reload > 0) supportPoses.set(id, { clip: 'reload', aiming: true, progress: 1 - kit.reload / kit.reloadLength, weapon })
      else if (timing.shot > 0) supportPoses.set(id, { clip: 'fire', progress: 1 - timing.shot / .17, weapon })
      else supportPoses.set(id, { clip: 'aim', progress: 0, weapon })
      return { point: member.position, speed: 0, reach: 0, activity: kit.reload > 0 ? 'Recarregando' : 'Dando cobertura' }
    },
    supportPose(id: HunterId) { return supportPoses.get(id) },
    interactHunt,
    photoSite(){
      if (!engaged() && exploration.hunter.hp > 0 && world.usable()) return hunts.photoSite(exploration.hunter.position)
    },
    get aiming() { return aiming },
    canSwitch() {
      const { position } = exploration.hunter
      const hunt = hunts.encounter
      if (hunt) return !hunt.targets.some(actor => actor.behavior === 'warning' &&
        Math.hypot(actor.x - position.x, actor.z - position.z) < 2.35)
      return !practice() || !arena.targets.some(echo => echo.phase === 'warning' &&
        Math.hypot(echo.x - position.x, echo.z - position.z) < 2.35)
    },
    switching(previous: HunterId) {
      inventory.interrupt(previous)
      pendingMelee = undefined
      aiming = false
      shot = mark = 0
    },
    prepare(motion: Motion, dt: number, allowActions: boolean): Point | undefined {
      supportPoses.clear()
      for (const timing of support.values()) {
        timing.cooldown = Math.max(0, timing.cooldown - dt)
        timing.shot = Math.max(0, timing.shot - dt)
      }
      inventory.update(dt)
      maneuvers.update(dt)
      shot = Math.max(0, shot - dt)
      mark = Math.max(0, mark - dt)
      if (pendingMelee) pendingMelee.delay -= dt
      aiming = allowActions && motion.aim && maneuvers.state(exploration.activeId).dodge === 0
      const id = exploration.activeId
      if (engaged() && allowActions && motion.dodge && !prior.dodge) {
        const magnitude = Math.hypot(motion.right, motion.forward)
        const forward = facing(exploration.yaw)
        const direction = magnitude > 0.15 ? {
          x: (motion.right * -forward.z + motion.forward * forward.x) / magnitude,
          z: (motion.right * forward.x + motion.forward * forward.z) / magnitude,
        } : forward
        if (maneuvers.dodge(id, direction, hunts.encounter ? loadouts.get(id)?.dodgeCost : undefined)) {
          cue('dodge')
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
      if (engaged() && !inArena(position)) {
        if (hunts.encounter) finishHunt('Você saiu da área da caçada.')
        else close('idle', 'Você saiu da área de treino.')
      }
      if (engaged()) {
        if (pendingMelee && pendingMelee.delay <= 0) {
          if (allowActions && pendingMelee.id === id) {
            attack('melee', 30, 1.75, 0.23)
          }
          pendingMelee = undefined
        }
        const state = maneuvers.state(id)
        if (allowActions && state.dodge === 0 && state.attack === 0) {
          if (motion.weapon || (motion.cycleWeapon && !prior.cycleWeapon)) {
            inventory.equip(id, motion.weapon ?? (inventory.state(id).equipped === 'pulse' ? 'scatter' : 'pulse'))
          }
          if (motion.reload && !prior.reload) {
            const trained = hunts.encounter && inventory.state(id).equipped === 'pulse'
            if (inventory.beginReload(id, trained ? loadouts.get(id)?.reload : undefined)) cue('reload')
          }
          if (motion.melee && !prior.melee && maneuvers.melee(id)) {
            inventory.interrupt(id)
            cue('swing')
            pendingMelee = { id, delay: meleeImpact }
          } else if (motion.fire && aiming) {
            const kit = inventory.state(id)
            const weapon = weapons[kit.equipped]
            const result = inventory.fire(id)
            if (result === 'empty' && !prior.fire) ui.announce('Carregador vazio. Use T para recarregar.')
            if (result === 'fired') {
              cue(kit.equipped)
              shot = 0.17
              attack(kit.equipped, weapon.damage, weapon.reach, weapon.assist)
            }
          }
        }
      }
      const hunt = hunts.encounter
      if (hunt) {
        hunt.step(dt, position, amount => damage(id, amount), blocked,
          world.environment.visibility, world.environment.period === 'night',
          motion.crouch, motion.fire ? 16 : Math.min(10, exploration.hunter.speed * 1.5))
        if (hunt.phase !== 'active') finishHunt(hunt.message, hunt.phase === 'failed')
      } else {
        arena.step(dt, position, amount => damage(id, amount), blocked)
      }
      if (!hunt && arena.phase === 'cleared' && snapshot.size) {
        snapshot.clear()
        aiming = false
        ui.announce('Treino concluído. Os dois ecos foram dissipados.')
      }
      if (engaged() && exploration.states[id].hp <= 0) {
        const next = hunterIds.find(other => other !== id && exploration.states[other].hp > 0 &&
          inArena(exploration.states[other].position) && world.canHandoff(other))
        if (next) world.handoff(next)
        else if (hunts.encounter) finishHunt('Equipe incapacitada. Você pode tentar a caçada novamente.')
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
      if (kit.reload > 0) return { clip: 'reload', aiming, progress: 1 - kit.reload / kit.reloadLength, weapon: kit.equipped }
      if (shot > 0) return { clip: 'fire', progress: 1 - shot / 0.17, weapon: kit.equipped }
      if (aiming) return { clip: 'aim', progress: 0, weapon: kit.equipped }
    },
    render(now: number, photographing: boolean) {
      sprites.update(arena, now, !hunts.encounter)
      hunts.render(now, exploration.hunter.position, photographing)
    },
    update(metrics: HTMLElement) {
      const id = exploration.activeId
      const kit = inventory.state(id)
      const load = kit.loads[kit.equipped]
      const name = weapons[kit.equipped].name
      const hunt = hunts.encounter
      const usable = world.usable()
      const active = engaged()
      hunts.update(exploration.hunter.position, usable, world.ghostReady(), practice(), metrics, performance.now())
      ui.update({
        hunt: !!hunt,
        active, aim: aiming, hit: mark > 0,
        available: active ? usable : canStart(usable),
        ammo: active ? `${name} · ${load.rounds} / ${load.reserve}${kit.reload > 0 ? ' · Recarregando' : ''}` : '',
        targets: (hunt?.targets ?? arena.targets).filter(echo => echo.hp > 0).length,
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
    dispose() {
      hunts.dispose()
      sprites.dispose()
    },
  }
}

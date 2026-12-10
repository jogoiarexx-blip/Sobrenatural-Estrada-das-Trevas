import { hunterIds } from '../characters/exploration'
import type { HunterId } from '../characters/exploration'

export const weapons = {
  pulse: { name: 'Pistola de pulso', capacity: 8, supply: 24, damage: 24, reach: 28, assist: 0.07, interval: 0.28, reload: 1.15 },
  scatter: { name: 'Escopeta espectral', capacity: 4, supply: 12, damage: 48, reach: 12, assist: 0.24, interval: 0.62, reload: 1.55 },
} as const

export const weaponIds = ['pulse', 'scatter'] as const
export type WeaponId = typeof weaponIds[number]

interface Load {
  rounds: number
  reserve: number
}

interface Loadout {
  equipped: WeaponId
  loads: Record<WeaponId, Load>
  cooldown: number
  reload: number
  reloadLength: number
}

function initial(): Loadout {
  return {
    equipped: 'pulse',
    loads: {
      pulse: { rounds: weapons.pulse.capacity, reserve: weapons.pulse.supply },
      scatter: { rounds: weapons.scatter.capacity, reserve: weapons.scatter.supply },
    },
    cooldown: 0,
    reload: 0, reloadLength: weapons.pulse.reload,
  }
}

export class Arsenal {
  private readonly kits = new Map(hunterIds.map(id => [id, initial()]))

  reset(): void {
    for (const id of hunterIds) this.kits.set(id, initial())
  }

  state(id: HunterId): Readonly<Loadout> {
    return this.kits.get(id)!
  }

  equip(id: HunterId, weapon: WeaponId): boolean {
    const kit = this.kits.get(id)!
    if (kit.equipped === weapon) return false
    kit.equipped = weapon
    kit.reload = 0
    return true
  }

  fire(id: HunterId): 'fired' | 'empty' | 'busy' {
    const kit = this.kits.get(id)!
    const load = kit.loads[kit.equipped]
    if (kit.reload > 0 || kit.cooldown > 0) return 'busy'
    if (load.rounds <= 0) return 'empty'
    load.rounds -= 1
    kit.cooldown = weapons[kit.equipped].interval
    return 'fired'
  }

  beginReload(id: HunterId, factor = 1): boolean {
    const kit = this.kits.get(id)!
    const weapon = weapons[kit.equipped]
    const load = kit.loads[kit.equipped]
    if (kit.reload > 0 || load.rounds >= weapon.capacity || load.reserve <= 0) return false
    kit.reloadLength = weapon.reload * factor
    kit.reload = kit.reloadLength
    return true
  }

  interrupt(id: HunterId): void {
    this.kits.get(id)!.reload = 0
  }

  update(dt: number): void {
    for (const kit of this.kits.values()) {
      kit.cooldown = Math.max(0, kit.cooldown - dt)
      if (kit.reload <= 0) continue
      kit.reload = Math.max(0, kit.reload - dt)
      if (kit.reload !== 0) continue
      const load = kit.loads[kit.equipped]
      const count = Math.min(load.reserve, weapons[kit.equipped].capacity - load.rounds)
      load.reserve -= count
      load.rounds += count
    }
  }
}

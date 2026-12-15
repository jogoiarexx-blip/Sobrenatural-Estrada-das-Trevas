export const goods = {
  ration: { name: 'Ração de viagem', buy: 1500, sell: 800, supply: 8, effect: 'Recupera 15 PV.' },
  medkit: { name: 'Kit médico', buy: 4500, sell: 2400, supply: 6, effect: 'Recupera 45 PV.' },
  tools: { name: 'Peças de manutenção', buy: 3500, sell: 1900, supply: 5, effect: 'Recupera 30% da condição do carro estacionado.' },
} as const

export type Good = keyof typeof goods
export const goodIds = Object.keys(goods) as Good[]
// The saved tank and pump prices stay in fuel units. Road transactions use millimetres.
export const fuelCapacity = 1_800_000
const unitsPerMetre = 800
export const fuelCost = (millimetres: number) => Math.floor(safeUnits(millimetres) * unitsPerMetre / 1000)
export const rangeMetres = (fuel: number) => fuel / unitsPerMetre
export const fuelPercent = (fuel: number) => fuel > 0 ? Math.max(1, Math.floor(100 * fuel / fuelCapacity)) : 0
export const onReserve = (fuel: number) => fuel < fuelCapacity * .2
export const roadsideFuel = 300_000
export const conditionMax = 10_000
export const servicePrices = { fuel: 4500, repair: 6500, rest: 4500 } as const
const stockLimit = 12
export const bagLimit = 30

export interface Economy {
  stock: Record<Good, number>
  bag: Record<Good, number>
  fuel: number
  condition: number
  spent: number
}

export type MarketAction =
  | { kind: 'buy' | 'sell' | 'use'; good: Good }
  | { kind: 'fuel' | 'topup' | 'repair' | 'rest' | 'aid' }
  | { kind: 'road'; distance: number; wear: number }

export function restock() {
  return { ration: goods.ration.supply, medkit: goods.medkit.supply, tools: goods.tools.supply }
}

export function newEconomy(): Economy {
  return { stock: restock(), bag: { ration: 0, medkit: 0, tools: 0 }, fuel: fuelCapacity, condition: conditionMax, spent: 0 }
}

export function fuelQuote(fuel: number) {
  const amount = Math.min(fuelCapacity / 4, Math.max(0, fuelCapacity - fuel))
  return { amount, cost: Math.ceil(amount * servicePrices.fuel / fuelCapacity) }
}

export function applyMarket(economy: Economy, wallet: number, action: MarketAction): Economy {
  const { stock, bag, fuel, condition, spent } = economy
  switch (action.kind) {
    case 'buy': {
      const { good } = action
      const price = goods[good].buy
      if (stock[good] === 0 || bag[good] >= bagLimit || wallet < price) return economy
      return { ...economy, stock: { ...stock, [good]: stock[good] - 1 }, bag: { ...bag, [good]: bag[good] + 1 }, spent: spent + price }
    }
    case 'sell': {
      const { good } = action
      const credit = goods[good].sell
      if (bag[good] === 0 || stock[good] >= stockLimit || spent < credit) return economy
      return { ...economy, stock: { ...stock, [good]: stock[good] + 1 }, bag: { ...bag, [good]: bag[good] - 1 }, spent: spent - credit }
    }
    case 'use': {
      const { good } = action
      if (!bag[good] || (good === 'tools' && condition >= conditionMax)) return economy
      return {
        ...economy, bag: { ...bag, [good]: bag[good] - 1 },
        condition: good === 'tools' ? Math.min(conditionMax, condition + 3000) : condition,
      }
    }
    case 'topup': {
      const { amount, cost } = fuelQuote(fuel)
      return amount && wallet >= cost ? { ...economy, fuel: fuel + amount, spent: spent + cost } : economy
    }
    case 'fuel':
      return fuel < fuelCapacity && wallet >= servicePrices.fuel
        ? { ...economy, fuel: fuelCapacity, spent: spent + servicePrices.fuel } : economy
    case 'repair':
      return condition < conditionMax && wallet >= servicePrices.repair
        ? { ...economy, condition: conditionMax, spent: spent + servicePrices.repair } : economy
    case 'rest':
      return wallet >= servicePrices.rest ? { ...economy, spent: spent + servicePrices.rest } : economy
    case 'aid':
      return fuel === 0 ? { ...economy, fuel: roadsideFuel } : economy
    case 'road': {
      const used = Math.min(fuelCapacity, fuelCost(action.distance))
      const wear = Math.min(conditionMax, safeUnits(action.wear))
      if ((!used || fuel === 0) && (!wear || condition === 0)) return economy
      return { ...economy, fuel: Math.max(0, fuel - used), condition: Math.max(0, condition - wear) }
    }
  }
}

const safeUnits = (value: number) => Number.isSafeInteger(value) ? Math.max(0, value) : 0
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const bounded = (value: unknown, limit: number): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= limit

function counts(value: unknown, maximum: number): value is Record<Good, number> {
  return record(value) && Object.keys(value).length === goodIds.length && goodIds.every(id => bounded(value[id], maximum))
}

export function validateEconomy(raw: unknown): Economy | undefined {
  if (!record(raw)) return
  const { stock, bag, fuel, condition, spent } = raw
  if (!counts(stock, stockLimit) || !counts(bag, bagLimit) || !bounded(fuel, fuelCapacity) ||
      !bounded(condition, conditionMax) || !bounded(spent, 18_001_000_000)) return
  return { stock, bag, fuel, condition, spent }
}

import { bagLimit, goodIds } from './market'
import type { Economy, Good } from './market'

export const properties = {
  cabana: { name: 'Cabana da Trilha', price: 800_000, capacity: 8 },
  'oficina-raven': { name: 'Garagem da Cascata', price: 1_500_000, capacity: 14 },
  bunker: { name: 'Bunker dos Caçadores', price: 2_500_000, capacity: 18 },
  fazenda: { name: 'Fazenda Holloway', price: 6_000_000, capacity: 22 },
} as const
export type PropertyId = keyof typeof properties
export const propertyIds = Object.keys(properties) as PropertyId[]
export const isProperty = (id: string | undefined): id is PropertyId => !!id && Object.hasOwn(properties, id)

export const improvements = {
  depot: { label: 'Ampliar depósito', price: 50_000 },
  infirmary: { label: 'Montar enfermaria', price: 85_000 },
  workshop: { label: 'Montar bancada', price: 70_000 },
} as const
export type Improvement = keyof typeof improvements
const improvementIds = Object.keys(improvements) as Improvement[]

export interface Holdings {
  stock: Record<Good, number>
  improvements: Improvement[]
}
export type Estate = Partial<Record<PropertyId, Holdings>>
export type PropertyAction =
  | { kind: 'buy' | 'unlock'; site: PropertyId }
  | { kind: 'upgrade'; site: PropertyId; improvement: Improvement }
  | { kind: 'deposit' | 'withdraw'; site: PropertyId; good: Good }

export const storageCount = (site: Holdings) => goodIds.reduce((sum, good) => sum + site.stock[good], 0)
export const capacity = (id: PropertyId, site: Holdings) => properties[id].capacity + (site.improvements.includes('depot') ? 8 : 0)

export function propertyActions(id: PropertyId): readonly Improvement[] {
  return id === 'bunker' ? improvementIds : ['depot']
}

export function applyProperty(estate: Estate, economy: Economy, wallet: number, canUnlock: boolean, action: PropertyAction) {
  const { site } = action
  if (!isProperty(site)) return
  const owned = estate[site]
  if (action.kind === 'buy' || action.kind === 'unlock') {
    const cost = action.kind === 'buy' ? properties[site].price : 0
    if (owned || wallet < cost || (action.kind === 'unlock' && (site !== 'bunker' || !canUnlock))) return
    const stock = { ration: 0, medkit: 0, tools: 0 }
    return { estate: { ...estate, [site]: { stock, improvements: [] } }, economy: { ...economy, spent: economy.spent + cost } }
  }
  if (!owned) return
  if (action.kind === 'upgrade') {
    const id = action.improvement
    if (!propertyActions(site).includes(id) || owned.improvements.includes(id) || wallet < improvements[id].price) return
    return {
      estate: { ...estate, [site]: { ...owned, improvements: [...owned.improvements, id] } },
      economy: { ...economy, spent: economy.spent + improvements[id].price },
    }
  }
  if ((action.kind !== 'deposit' && action.kind !== 'withdraw') || !goodIds.includes(action.good)) return
  const good = action.good
  const amount = action.kind === 'deposit' ? 1 : -1
  if (amount > 0 ? !economy.bag[good] || storageCount(owned) >= capacity(site, owned) : !owned.stock[good] || economy.bag[good] >= bagLimit) return
  return {
    estate: { ...estate, [site]: { ...owned, stock: { ...owned.stock, [good]: owned.stock[good] + amount } } },
    economy: { ...economy, bag: { ...economy.bag, [good]: economy.bag[good] - amount } },
  }
}

const object = (raw: unknown): raw is Record<string, unknown> => !!raw && typeof raw === 'object' && !Array.isArray(raw)

export function validateEstate(raw: unknown): Estate | undefined {
  if (!object(raw)) return
  const estate: Estate = {}
  for (const [id, holding] of Object.entries(raw)) {
    if (!isProperty(id) || !object(holding) || Object.keys(holding).length !== 2 || !object(holding.stock) ||
        !Array.isArray(holding.improvements) || new Set(holding.improvements).size !== holding.improvements.length ||
        !holding.improvements.every(item => propertyActions(id).includes(item))) return
    const stock = holding.stock
    if (Object.keys(stock).length !== goodIds.length ||
        !goodIds.every(good => typeof stock[good] === 'number' && Number.isSafeInteger(stock[good]) && stock[good] >= 0)) return
    const owned = { stock: stock as Holdings['stock'], improvements: holding.improvements as Improvement[] }
    if (storageCount(owned) > capacity(id, owned)) return
    estate[id] = owned
  }
  return estate
}

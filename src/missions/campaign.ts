import { applyMarket, newEconomy, restock, validateEconomy } from '../economy/market'
import type { Economy, MarketAction } from '../economy/market'
import { speciesIds } from '../investigation/case-file'
import type { SpeciesId } from '../investigation/case-file'
import { fixedPayout, generateContract, hasProof } from './director'

export interface Campaign {
  seed: number
  index: number
  phase: 'offered' | 'accepted' | 'settled'
  evidence: number
  fixedEvidence: Partial<Record<SpeciesId, number>>
  fixedPaid: SpeciesId[]
  contractTotal: number
  wallet: number
  economy: Economy
}

export type CampaignAction =
  | { type: 'market'; action: MarketAction }
  | { type: 'accept' | 'next' | 'settle'; id: string }
  | { type: 'evidence'; id: string; sign: number }
  | { type: 'fixed-evidence'; species: SpeciesId; sign: number }
  | { type: 'fixed-settle'; species: SpeciesId }

export function newCampaign(seed: number): Campaign {
  return { seed, index: 1, phase: 'offered', evidence: 0, fixedEvidence: {}, fixedPaid: [], contractTotal: 0, wallet: 50000, economy: newEconomy() }
}

export function applyCampaign(state: Campaign, action: CampaignAction): Campaign {
  if (action.type === 'market') {
    const economy = applyMarket(state.economy, state.wallet, action.action)
    return economy === state.economy ? state
      : { ...state, economy, wallet: state.wallet + state.economy.spent - economy.spent }
  }
  if ('species' in action) {
    const species = action.species
    if (state.fixedPaid.includes(species)) return state
    const old = state.fixedEvidence[species] ?? 0
    if (action.type === 'fixed-evidence') {
      if (species === 'fantasma' || (action.sign !== 0 && action.sign !== 1) ||
          (state.phase === 'accepted' && generateContract(state.seed, state.index).anchor === species)) return state
      const next = old | (1 << action.sign)
      return next === old ? state : { ...state, fixedEvidence: { ...state.fixedEvidence, [species]: next } }
    }
    if (species !== 'fantasma' && old !== 3) return state
    return { ...state, fixedPaid: [...state.fixedPaid, species], wallet: state.wallet + fixedPayout[species], economy: { ...state.economy, stock: restock() } }
  }

  const contract = generateContract(state.seed, state.index)
  if (contract.id !== action.id) return state
  if (action.type === 'accept' && state.phase === 'offered') return { ...state, phase: 'accepted' }
  if (action.type === 'next' && state.phase === 'settled' && state.index < 100_000) {
    return { ...state, index: state.index + 1, phase: 'offered', evidence: 0 }
  }
  if (state.phase !== 'accepted') return state
  if (action.type === 'evidence' && Number.isInteger(action.sign) && action.sign >= 0 && action.sign <= 2) {
    const next = state.evidence | (1 << action.sign)
    return next === state.evidence ? state : { ...state, evidence: next }
  }
  if (action.type !== 'settle' || !hasProof(state.evidence)) return state
  return {
    ...state, phase: 'settled', contractTotal: state.contractTotal + contract.payout, wallet: state.wallet + contract.payout,
    economy: { ...state.economy, stock: restock() },
  }
}

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
const isSpecies = (value: unknown): value is SpeciesId => speciesIds.some(species => species === value)

function validate(raw: unknown, legacy: boolean): Campaign | undefined {
  if (!record(raw)) return
  const { seed, index, phase, evidence, fixedEvidence, fixedPaid, contractTotal, wallet } = raw
  if (!integer(seed, 0, 0xffffffff) || !integer(index, 1, 100_000) ||
      (phase !== 'offered' && phase !== 'accepted' && phase !== 'settled') ||
      !integer(evidence, 0, 7) || !record(fixedEvidence) || !Array.isArray(fixedPaid) ||
      fixedPaid.length > speciesIds.length || !fixedPaid.every(isSpecies) || new Set(fixedPaid).size !== fixedPaid.length ||
      !integer(contractTotal, 0, 18_000_000_000) || !integer(wallet, 0, 18_001_000_000)) return
  if (Object.entries(fixedEvidence).some(([species, mask]) => !isSpecies(species) || species === 'fantasma' || !integer(mask, 1, 3))) return
  if (fixedPaid.some(species => species !== 'fantasma' && fixedEvidence[species] !== 3)) return
  if ((phase === 'offered' && evidence !== 0) || (phase === 'settled' && !hasProof(evidence))) return
  const economy = legacy ? newEconomy() : validateEconomy(raw.economy)
  if (!economy) return
  const solved = index - (phase === 'settled' ? 0 : 1)
  const currentPayout = phase === 'settled' ? generateContract(seed, index).payout : 0
  if (contractTotal < Math.max(currentPayout, solved * 29750) || contractTotal > solved * 175000 ||
      wallet !== 50000 + contractTotal + fixedPaid.reduce((sum, species) => sum + fixedPayout[species], 0) - economy.spent) return
  return { seed, index, phase, evidence, fixedEvidence: fixedEvidence as Campaign['fixedEvidence'], fixedPaid, contractTotal, wallet, economy }
}

function checksum(state: Omit<Campaign, 'economy'> | Campaign) {
  let hash = 2166136261
  const data = JSON.stringify(state)
  for (let i = 0; i < data.length; i += 1) hash = Math.imul(hash ^ data.charCodeAt(i), 16777619)
  return (hash >>> 0).toString(16)
}

export function encodeCampaign(state: Campaign) {
  return { schemaVersion: 2, gameVersion: '0.8.0', timestamp: Date.now(), slotId: 'blackwood', payload: state, integrityHash: checksum(state) }
}

export function decodeCampaign(raw: unknown) {
  if (!record(raw) || (raw.schemaVersion !== 1 && raw.schemaVersion !== 2) || raw.slotId !== 'blackwood') return
  const state = validate(raw.payload, raw.schemaVersion === 1)
  if (!state) return
  const { economy: _economy, ...legacy } = state
  const integrity = checksum(raw.schemaVersion === 1 ? legacy : state)
  return raw.integrityHash === integrity ? state : undefined
}

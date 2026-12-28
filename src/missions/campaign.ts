import { resolveEpitaph, resolveLetter } from './epitaph'
import type { EpitaphAction, LetterAction } from './epitaph'
import { applyFrequency, validFrequency } from './frequency'
import type { FrequencyAction, FrequencyStage } from './frequency'
import { resolveShaft, validShaft } from '../mine/shaft'
import type { ShaftAction, Stage as ShaftStage } from '../mine/shaft'
import { reconnect, validCircuit } from '../mine/depths'
import type { Circuit, CircuitAction } from '../mine/depths'
import { applyEcho, validEcho } from './echo'
import type { EchoAction, EchoStage } from './echo'
import { applyPact, ending, fieldAlly, validPact } from './pact'
import type { Pact, PactAction } from './pact'
import { applyWatch, validWatch } from './watchlight'
import type { WatchAction, WatchStage } from './watchlight'
import { applyRescue, validCargo, validRescue } from './road-rescue'
import type { Cargo, Rescue, RescueAction } from './road-rescue'
import { applyPassage } from './passenger'
import type { Passage, PassageAction } from './passenger'
import { applySignal } from './crews'
import type { SignalAction } from './crews'
import { applyNegatives, validNegatives } from './negatives'
import type { NegativeAction, Negatives } from './negatives'
import { applyGallery, validGallery } from './gallery'
import type { GalleryStage, GalleryAction } from './gallery'
import { applyTrain, validTrain } from './last-train'
import type { TrainStage, TrainAction } from './last-train'
import { applyBroadcast, validBroadcast } from './broadcast'
import type { Broadcast, BroadcastAction } from './broadcast'
import { readEvidence, validCases } from './interior-cases'
import type { CaseProgress, Reading } from './interior-cases'
import { relays } from '../world/environment/relays'
import { advance, validSeason } from './season'
import type { Season, StoryAction } from './season'
import { applyNetwork, contractRelations, emptyRelations, sponsorFor, validateRelations } from '../network/relations'
import type { NetworkAction, Relations } from '../network/relations'
import { applyProperty, validateEstate } from '../economy/properties'
import type { Estate, PropertyAction, PropertyId } from '../economy/properties'
import type { HunterId } from '../characters/exploration'
import { award, awardHunt, milestones, newProgression, validateProgression } from '../progression/progression'
import type { HuntActivity, Milestone, Progression } from '../progression/progression'
import { applyWorkshop } from '../progression/workshop'
import type { WorkshopAction } from '../progression/workshop'
import { applyMarket, bagLimit, fuelCapacity, newEconomy, restock, validateEconomy } from '../economy/market'
import type { Economy, MarketAction } from '../economy/market'
import { speciesIds } from '../investigation/case-file'
import type { SpeciesId } from '../investigation/case-file'
import { fixedPayout, generateContract, hasProof } from './director'
import { maximumMinute, nextVisitTime, periodAt, startMinute } from '../world/environment/cycle'
import { eventAvailable, rewardBit } from '../world/environment/road-events'
import type { RoadReward } from '../world/environment/road-events'

interface WorldProgress {
  minute: number
  roadside: number
}

export interface Campaign {
  pact?: Pact
  frequency?: FrequencyStage
  epitaph?: number
  valeLetter?: 1 | 2 | 3
  shaft?: ShaftStage
  circuit?: Circuit
  echo?: EchoStage
  watch?: WatchStage
  cargo?: Cargo
  rescue?: Rescue
  passenger?: Passage
  signalStage?: number
  negatives?: Negatives
  gallery?: GalleryStage
  train?: TrainStage
  broadcast?: Broadcast
  cases?: CaseProgress
  relay?: number
  season?: Season
  seed: number
  index: number
  phase: 'offered' | 'accepted' | 'settled'
  evidence: number
  fixedEvidence: Partial<Record<SpeciesId, number>>
  fixedPaid: SpeciesId[]
  contractTotal: number
  wallet: number
  economy: Economy
  progression: Progression
  world?: WorldProgress
  estate?: Estate
  relations?: Relations
}

export type CampaignAction =
  | EpitaphAction
  | LetterAction
  | PactAction
  | FrequencyAction
  | ShaftAction
  | CircuitAction
  | EchoAction
  | WatchAction
  | RescueAction
  | PassageAction
  | SignalAction
  | NegativeAction
  | GalleryAction
  | TrainAction
  | BroadcastAction
  | Reading
  | { type: 'relay'; stage: number; minute: number }
  | { type: 'story'; action: StoryAction }
  | { type: 'network'; action: NetworkAction }
  | { type: 'sponsored'; id: string }
  | { type: 'property'; action: PropertyAction }
  | { type: 'checkpoint'; site: PropertyId }
  | { type: 'overnight'; minute: number }
  | { type: 'world-time'; minute: number }
  | { type: 'road-event'; event: RoadReward; minute: number }
  | { type: 'market'; action: MarketAction; actor?: HunterId }
  | { type: 'workshop'; action: WorkshopAction }
  | { type: 'milestones'; events: readonly Milestone[] }
  | { type: 'travel'; id: string; actor: HunterId }
  | { type: 'accept' | 'next'; id: string }
  | { type: 'settle'; id: string; activity?: HuntActivity }
  | { type: 'evidence'; id: string; sign: number; actor?: HunterId }
  | { type: 'fixed-evidence'; species: SpeciesId; sign: number; actor?: HunterId }
  | { type: 'fixed-settle'; species: SpeciesId; activity?: HuntActivity }

export function newCampaign(seed: number): Campaign {
  return { seed, index: 1, phase: 'offered', evidence: 0, fixedEvidence: {}, fixedPaid: [], contractTotal: 0, wallet: 50000, economy: newEconomy(), progression: newProgression() }
}

export const earnedBunker = (state: Campaign) => state.contractTotal > 0 || state.fixedPaid.length > 0

// Optional investigations can be completed before the corresponding chapter.
function linkEvidence(state: Campaign): Campaign {
  const s = state.season
  if (s?.step === 6 && state.negatives) {
    const mask = state.negatives.mask
    const clues = s.clues | (mask & 1) | ((mask & 4) >> 1)
    return clues === s.clues ? state : { ...state, season: { ...s, clues } }
  }
  if (s?.step !== 5) return state
  const clues = s.clues | (state.train === 'closed' || state.echo === 7 ? 1 : 0) | (state.gallery === 'resolved' || state.signalStage === 3 ? 2 : 0)
  return clues === s.clues ? state : { ...state, season: { ...s, clues } }
}

export function applyCampaign(state: Campaign, action: CampaignAction): Campaign {
  if (action.type === 'vale-letter') return resolveLetter(state, action)
  if (action.type === 'epitaph') return resolveEpitaph(state,action)
  if (action.type === 'frequency') return applyFrequency(state,action)
  if (action.type === 'shaft') return resolveShaft(state,action)
  if (action.type === 'circuit') return reconnect(state,action)
  if (action.type === 'echo') {
    const next = applyEcho(state, action)
    return next === state ? state : linkEvidence(next)
  }
  if (action.type === 'pact') return applyPact(state, action)
  if (action.type === 'watch') return applyWatch(state,action)
  if (action.type === 'cargo' || action.type === 'rescue') return applyRescue(state,action)
  if (action.type === 'passenger') return applyPassage(state,action)
  if (action.type === 'signal') {
    const next = applySignal(state, action)
    return next === state ? state : linkEvidence(next)
  }
  if (action.type === 'negatives') {
    const next = applyNegatives(state, action)
    return next === state ? state : linkEvidence(next)
  }
  if (action.type === 'train' || action.type === 'gallery') {
    const next = action.type === 'train' ? applyTrain(state, action) : applyGallery(state, action)
    return next === state ? state : linkEvidence(next)
  }
  if (action.type === 'broadcast') return applyBroadcast(state, action)
  if (action.type === 'read') return readEvidence(state, action)
  if (action.type === 'relay') {
    const world = state.world ?? { minute: startMinute, roadside: 0 }
    if (action.stage !== (state.relay ?? 0) || action.stage >= relays.length ||
        !integer(action.minute, world.minute, maximumMinute) || periodAt(action.minute) !== 'night') return state
    const relay = action.stage + 1
    let economy = state.economy
    if (relay === relays.length) {
      const bag = economy.bag
      if (bag.tools >= bagLimit) return state
      economy = { ...economy, bag: { ...bag, tools: bag.tools + 1 } }
    }
    return { ...state, relay, economy, world: { ...world, minute: action.minute } }
  }
  if (action.type === 'story') {
    const next = advance(state, action.action)
    return next === state ? state : linkEvidence(next)
  }
  if (action.type === 'network') {
    const world = state.world ?? { minute: startMinute, roadside: 0 }
    if (action.action.kind === 'deploy' && fieldAlly(state.pact) === action.action.contact) return state
    const partner = action.action.kind === 'recruit' && !!ending(state.pact) && state.pact?.ally === action.action.contact
    const result = applyNetwork(state.relations ?? emptyRelations, state.economy, state.wallet, state.seed,
      earnedBunker(state) || partner, world.minute, action.action)
    if (!result) return state
    const { relations, economy, minute } = result
    return { ...state, relations, economy,
      wallet: state.wallet + state.economy.spent - economy.spent,
      ...(minute > world.minute ? { world: { ...world, minute } } : {}),
    }
  }
  if (action.type === 'checkpoint') return state
  if (action.type === 'property') {
    const next = applyProperty(state.estate ?? {}, state.economy, state.wallet, earnedBunker(state), action.action)
    return next ? { ...state, ...next, wallet: state.wallet + state.economy.spent - next.economy.spent } : state
  }
  if (action.type === 'world-time' || action.type === 'road-event') {
    if (!integer(action.minute, startMinute, maximumMinute)) return state
    const progress = state.world ?? { minute: startMinute, roadside: 0 }
    const minute = Math.max(progress.minute, action.minute)
    if (action.type === 'world-time') return minute === progress.minute ? state : {
      ...state, world: { ...progress, minute },
    }
    const event = action.event
    if ((event !== 'cache' && event !== 'beacon') ||
        !eventAvailable(event, periodAt(action.minute), 'clear', progress.roadside)) return state
    const { economy } = state
    const fuel = event === 'cache' ? Math.min(fuelCapacity, economy.fuel + 180_000) : economy.fuel
    const medkit = event === 'beacon' ? Math.min(bagLimit, economy.bag.medkit + 1) : economy.bag.medkit
    if (fuel === economy.fuel && medkit === economy.bag.medkit) return state
    return {
      ...state, economy: { ...economy, fuel, bag: { ...economy.bag, medkit } },
      world: { minute, roadside: progress.roadside | rewardBit(event) },
    }
  }
  if (action.type === 'overnight') {
    const world = state.world ?? { minute: startMinute, roadside: 0 }
    if (!integer(action.minute, world.minute, maximumMinute)) return state
    const minute = nextVisitTime(action.minute, 'morning')
    if (minute === maximumMinute) return state
    const economy = applyMarket(state.economy, state.wallet, { kind: 'rest' })
    if (economy === state.economy) return state
    return { ...state, world: { ...world, minute }, economy, wallet: state.wallet + state.economy.spent - economy.spent }
  }
  if (action.type === 'market') {
    const economy = applyMarket(state.economy, state.wallet, action.action)
    if (economy === state.economy) return state
    const mechanic = action.action.kind === 'repair' || (action.action.kind === 'use' && action.action.good === 'tools')
    const progression = mechanic && action.actor && economy.condition - state.economy.condition >= 300 ? award(state.progression, action.actor, 'mechanic', 22) : state.progression
    return { ...state, economy, progression, wallet: state.wallet + state.economy.spent - economy.spent }
  }
  if (action.type === 'workshop') {
    const result = applyWorkshop(state.progression, state.economy, state.wallet, action.action)
    return result ? { ...state, ...result, wallet: state.wallet + state.economy.spent - result.economy.spent } : state
  }
  if (action.type === 'milestones') {
    const progression = milestones(state.progression, action.events)
    return progression === state.progression ? state : { ...state, progression }
  }
  if ('species' in action) {
    const species = action.species
    if (state.fixedPaid.includes(species)) return state
    const old = state.fixedEvidence[species] ?? 0
    if (action.type === 'fixed-evidence') {
      if (species === 'fantasma' || (action.sign !== 0 && action.sign !== 1) ||
          (state.phase === 'accepted' && generateContract(state.seed, state.index).anchor === species)) return state
      const next = old | (1 << action.sign)
      return next === old ? state : {
        ...state, fixedEvidence: { ...state.fixedEvidence, [species]: next },
        progression: action.actor ? award(state.progression, action.actor, 'investigate', 16) : state.progression,
      }
    }
    if (species !== 'fantasma' && old !== 3) return state
    return {
      ...state, fixedPaid: [...state.fixedPaid, species], wallet: state.wallet + fixedPayout[species],
      economy: { ...state.economy, stock: restock() },
      progression: awardHunt(state.progression, species, action.activity, false),
      relations: contractRelations(state.relations ?? emptyRelations, false),
    }
  }

  const contract = generateContract(state.seed, state.index)
  if (contract.id !== action.id) return state
  if (action.type === 'sponsored' && state.phase === 'offered') {
    const relation = state.relations ?? emptyRelations
    const patron = sponsorFor(state.seed, state.index)
    return (relation.factions[patron] ?? 0) <= -25 ? state : {
      ...state, phase: 'accepted', relations: { ...relation, patron },
    }
  }
  if (action.type === 'accept' && state.phase === 'offered') return { ...state, phase: 'accepted' }
  if (action.type === 'next' && state.phase === 'settled' && state.index < 100_000) {
    return { ...state, index: state.index + 1, phase: 'offered', evidence: 0 }
  }
  if (state.phase !== 'accepted') return state
  if (action.type === 'travel') {
    if (state.progression.travelIndex >= state.index) return state
    const progression = award({ ...state.progression, travelIndex: state.index }, action.actor, 'drive', 45, 24)
    return { ...state, progression }
  }
  if (action.type === 'evidence' && Number.isInteger(action.sign) && action.sign >= 0 && action.sign <= 2) {
    const next = state.evidence | (1 << action.sign)
    return next === state.evidence ? state : {
      ...state, evidence: next,
      progression: action.actor ? award(state.progression, action.actor, 'investigate', 16) : state.progression,
    }
  }
  if (action.type !== 'settle' || !hasProof(state.evidence)) return state
  return {
    ...state, phase: 'settled', contractTotal: state.contractTotal + contract.payout, wallet: state.wallet + contract.payout,
    economy: { ...state.economy, stock: restock() },
    progression: awardHunt(state.progression, contract.anchor, action.activity, true),
    relations: contractRelations(state.relations ?? emptyRelations, true, sponsorFor(state.seed, state.index)),
  }
}

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
const isSpecies = (value: unknown): value is SpeciesId => speciesIds.some(species => species === value)

function validate(raw: unknown, schema: number): Campaign | undefined {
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
  const economy = schema === 1 ? newEconomy() : validateEconomy(raw.economy)
  const progression = schema < 3 ? newProgression() : validateProgression(raw.progression)
  if (!economy || !progression || progression.travelIndex > index) return
  const solved = index - (phase === 'settled' ? 0 : 1)
  const currentPayout = phase === 'settled' ? generateContract(seed, index).payout : 0
  if (contractTotal < Math.max(currentPayout, solved * 29750) || contractTotal > solved * 175000 ||
      wallet !== 50000 + contractTotal + fixedPaid.reduce((sum, species) => sum + fixedPayout[species], 0) - economy.spent) return
  return { seed, index, phase, evidence, fixedEvidence: fixedEvidence as Campaign['fixedEvidence'], fixedPaid, contractTotal, wallet, economy, progression }
}

function checksum(state: unknown) {
  let hash = 2166136261
  const data = JSON.stringify(state)
  for (let i = 0; i < data.length; i += 1) hash = Math.imul(hash ^ data.charCodeAt(i), 16777619)
  return (hash >>> 0).toString(16)
}

export function encodeCampaign(state: Campaign) {
  const { epitaph, valeLetter, frequency, shaft, circuit, echo, pact, watch, cargo, rescue, passenger, signalStage, negatives, gallery, train, broadcast, cases, relay, season, world, estate, relations, progression, ...campaign } = state
  const { regionalRoute, ...legacy } = progression
  const payload = { ...campaign, progression: legacy }
  const integrityHash = checksum(payload)
  const envelope = { schemaVersion: 3, gameVersion: '0.15.0', timestamp: Date.now(), slotId: 'blackwood', payload, integrityHash }
  return {
    ...envelope,
    ...(valeLetter ? { valeLetter, valeLetterHash: checksum([integrityHash, epitaph, valeLetter]) } : {}),
    ...(epitaph ? {epitaph,epitaphHash:checksum([integrityHash,epitaph])} : {}),
    ...(frequency ? { frequency, frequencyHash: checksum([integrityHash, shaft, frequency]) } : {}),
    ...(shaft ? { shaft, shaftHash: checksum([integrityHash, circuit, shaft]) } : {}),
    ...(circuit ? { circuit, circuitHash: checksum([integrityHash, circuit]) } : {}),
    ...(echo ? { echo, echoHash: checksum([integrityHash, echo]) } : {}),
    ...(pact ? { pact, pactHash: checksum([integrityHash, pact]) } : {}),
    ...(watch ? { watch, watchHash: checksum([integrityHash, watch]) } : {}),
    ...(cargo ? { cargo, cargoHash: checksum([integrityHash, cargo]) } : {}),
    ...(rescue ? { rescue, rescueHash: checksum([integrityHash, rescue]) } : {}),
    ...(passenger ? { passenger, passengerHash: checksum([integrityHash, passenger]) } : {}),
    ...(signalStage ? { signalStage, signalHash: checksum([integrityHash, signalStage]) } : {}),
    ...(negatives ? { negatives, negativesHash: checksum([integrityHash, negatives]) } : {}),
    ...(gallery ? { gallery, galleryHash: checksum([integrityHash, gallery]) } : {}),
    ...(train ? { train, trainHash: checksum([integrityHash, train]) } : {}),
    ...(broadcast ? { broadcast, broadcastHash: checksum([integrityHash, broadcast]) } : {}),
    ...(cases ? { cases, casesHash: checksum([integrityHash, cases]) } : {}),
    ...(relay ? { relay, relayHash: checksum([integrityHash, relay]) } : {}),
    ...(season ? { season, seasonHash: checksum([integrityHash, season]) } : {}),
    ...(regionalRoute === undefined ? {} : { regionalRoute, regionalIntegrityHash: checksum([integrityHash, regionalRoute]) }),
    ...(relations ? { relations, relationsHash: checksum([integrityHash, relations]) } : {}),
    ...(estate ? { estate, estateIntegrityHash: checksum([integrityHash, estate]) } : {}),
    ...(world ? { world, worldIntegrityHash: checksum([integrityHash, world.minute, world.roadside]) } : {}),
  }
}

export function decodeCampaign(raw: unknown) {
  if (!record(raw) || (raw.schemaVersion !== 1 && raw.schemaVersion !== 2 && raw.schemaVersion !== 3) ||
      raw.slotId !== 'blackwood') return
  const state = validate(raw.payload, raw.schemaVersion)
  if (!state) return
  const { progression: _progression, ...v2 } = state
  const { economy: _economy, ...v1 } = v2
  const integrity = checksum(raw.schemaVersion === 1 ? v1 : raw.schemaVersion === 2 ? v2 : state)
  if (raw.integrityHash !== integrity) return
  if (raw.epitaph !== undefined || raw.epitaphHash !== undefined) {
    if (raw.schemaVersion !== 3 || !integer(raw.epitaph,1,3) || raw.epitaphHash !== checksum([integrity,raw.epitaph])) return
    state.epitaph = raw.epitaph
  }
  if (raw.valeLetter !== undefined || raw.valeLetterHash !== undefined) {
    const step = raw.valeLetter
    if (!state.epitaph || (step !== 1 && step !== 2 && step !== 3) ||
        raw.valeLetterHash !== checksum([integrity, state.epitaph, step])) return
    state.valeLetter = step
  }
  if (raw.regionalRoute !== undefined || raw.regionalIntegrityHash !== undefined) {
    if (raw.schemaVersion !== 3 || !integer(raw.regionalRoute, 0, 3) ||
        raw.regionalIntegrityHash !== checksum([integrity, raw.regionalRoute])) return
    state.progression = { ...state.progression, regionalRoute: raw.regionalRoute }
  }
  if (raw.world !== undefined || raw.worldIntegrityHash !== undefined) {
    if (raw.schemaVersion !== 3 || !record(raw.world) || !integer(raw.world.minute, startMinute, maximumMinute) ||
        !integer(raw.world.roadside, 0, 3) || raw.worldIntegrityHash !== checksum([integrity, raw.world.minute, raw.world.roadside])) return
    state.world = { minute: raw.world.minute, roadside: raw.world.roadside }
  }
  if (raw.estate !== undefined || raw.estateIntegrityHash !== undefined) {
    if (raw.schemaVersion !== 3) return
    const estate = validateEstate(raw.estate)
    if (!estate || raw.estateIntegrityHash !== checksum([integrity, raw.estate])) return
    state.estate = estate
  }
  if (raw.circuit !== undefined || raw.circuitHash !== undefined) {
    if (raw.schemaVersion !== 3 || !validCircuit(raw.circuit) || raw.circuitHash !== checksum([integrity,raw.circuit])) return
    state.circuit = raw.circuit
  }
  if (raw.shaft !== undefined || raw.shaftHash !== undefined) {
    if (state.circuit !== 7 || !validShaft(raw.shaft) ||
        raw.shaftHash !== checksum([integrity, state.circuit, raw.shaft])) return
    state.shaft = raw.shaft
  }
  if (raw.frequency !== undefined || raw.frequencyHash !== undefined) {
    if (state.shaft !== 'safe' || !validFrequency(raw.frequency) ||
        raw.frequencyHash !== checksum([integrity, state.shaft, raw.frequency])) return
    state.frequency = raw.frequency
  }
  if (raw.echo !== undefined || raw.echoHash !== undefined) {
    if (raw.schemaVersion !== 3 || !validEcho(raw.echo) || raw.echoHash !== checksum([integrity,raw.echo])) return
    state.echo = raw.echo
  }
  if (raw.watch !== undefined || raw.watchHash !== undefined) {
    if (raw.schemaVersion !== 3 || !validWatch(raw.watch,!!state.estate?.bunker) ||
        raw.watchHash !== checksum([integrity,raw.watch])) return
    state.watch = raw.watch
  }
  if (raw.cargo !== undefined || raw.cargoHash !== undefined) {
    if (raw.schemaVersion !== 3 || !validCargo(raw.cargo) || raw.cargoHash !== checksum([integrity, raw.cargo])) return
    state.cargo = raw.cargo
  }
  if (raw.rescue !== undefined || raw.rescueHash !== undefined) {
    if (raw.schemaVersion !== 3 || !validRescue(raw.rescue) || raw.rescueHash !== checksum([integrity, raw.rescue])) return
    state.rescue = raw.rescue
  }
  if (raw.passenger !== undefined || raw.passengerHash !== undefined) {
    const stage = raw.passenger
    if (raw.schemaVersion !== 3 || (stage !== 'waiting' && stage !== 'aboard' && stage !== 'air' && stage !== 'home') ||
      raw.passengerHash !== checksum([integrity,stage])) return
    state.passenger = stage
  }
  if (raw.signalStage !== undefined || raw.signalHash !== undefined) {
    if (raw.schemaVersion !== 3 || !integer(raw.signalStage,1,3) || raw.signalHash !== checksum([integrity,raw.signalStage])) return
    state.signalStage = raw.signalStage
  }
  if (raw.negatives !== undefined || raw.negativesHash !== undefined) {
    if (raw.schemaVersion !== 3 || !validNegatives(raw.negatives) || raw.negativesHash !== checksum([integrity, raw.negatives])) return
    state.negatives = raw.negatives
  }
  if (raw.gallery !== undefined || raw.galleryHash !== undefined) {
    if (raw.schemaVersion !== 3 || !validGallery(raw.gallery) || raw.galleryHash !== checksum([integrity, raw.gallery])) return
    state.gallery = raw.gallery
  }
  if (raw.train !== undefined || raw.trainHash !== undefined) {
    if (raw.schemaVersion !== 3 || !validTrain(raw.train) || raw.trainHash !== checksum([integrity, raw.train])) return
    state.train = raw.train
  }
  if (raw.broadcast !== undefined || raw.broadcastHash !== undefined) {
    if (raw.schemaVersion !== 3 || !validBroadcast(raw.broadcast) ||
        raw.broadcastHash !== checksum([integrity, raw.broadcast])) return
    state.broadcast = raw.broadcast
  }
  if (raw.cases !== undefined || raw.casesHash !== undefined) {
    if (raw.schemaVersion !== 3 || !validCases(raw.cases) || raw.casesHash !== checksum([integrity, raw.cases])) return
    state.cases = raw.cases
  }
  if (raw.relay !== undefined || raw.relayHash !== undefined) {
    if (raw.schemaVersion !== 3 || !integer(raw.relay, 1, relays.length) ||
        raw.relayHash !== checksum([integrity, raw.relay])) return
    state.relay = raw.relay
  }
  if (raw.season !== undefined || raw.seasonHash !== undefined) {
    const season = raw.season as Season
    if (raw.schemaVersion !== 3 || !validSeason(season, state) || raw.seasonHash !== checksum([integrity, season])) return
    state.season = season
  }
  if (raw.relations !== undefined || raw.relationsHash !== undefined) {
    const relations = validateRelations(raw.relations)
    if (raw.schemaVersion !== 3 || !relations || raw.relationsHash !== checksum([integrity, relations]) ||
        (relations.patron && (state.phase !== 'accepted' || relations.patron !== sponsorFor(state.seed, state.index)))) return
    state.relations = relations
  }
  if (raw.pact !== undefined || raw.pactHash !== undefined) {
    if (raw.schemaVersion !== 3 || !validPact(raw.pact, state.relations) || raw.pactHash !== checksum([integrity, raw.pact])) return
    state.pact = raw.pact
  }
  return state
}

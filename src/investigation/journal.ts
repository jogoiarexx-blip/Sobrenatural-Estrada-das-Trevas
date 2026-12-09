import { caseFile, clues, speciesIds } from './case-file'
import type { Area, ClueId, SpeciesId } from './case-file'
import type { Point } from '../world/training-ground'

export interface JournalState {
  collected: ClueId[]
  hypothesis: SpeciesId | null
  confirmed: SpeciesId | null
}

export function emptyJournal(): JournalState {
  return { collected: [], hypothesis: null, confirmed: null }
}

export function knownSpecies(value: unknown): value is SpeciesId {
  return speciesIds.some(species => species === value)
}

export function knownClue(value: unknown): value is ClueId {
  return clues.some(clue => clue.id === value)
}

export function assess(state: JournalState, hypothesis: SpeciesId) {
  const evidence = clues.filter(clue => state.collected.includes(clue.id) &&
    clue.supports.some(species => species === hypothesis))
  const manifestation = evidence.some(clue => clue.kind === 'manifestation')
  const anchor = evidence.some(clue => clue.kind === 'anchor')
  return { evidence, manifestation, anchor, supported: manifestation && anchor }
}

export function compare(state: JournalState, hypothesis: SpeciesId): JournalState {
  if (state.confirmed || state.hypothesis === hypothesis) return state
  return { ...state, hypothesis }
}

export function confirm(state: JournalState): JournalState {
  if (state.confirmed || !state.hypothesis || !assess(state, state.hypothesis).supported) return state
  return { ...state, confirmed: state.hypothesis }
}

export function record(state: JournalState, clue: ClueId): JournalState {
  return state.collected.includes(clue) ? state : { ...state, collected: [...state.collected, clue] }
}

export function mergeRecords(previous: JournalState, incoming: JournalState): JournalState {
  return {
    collected: clues.filter(clue => previous.collected.includes(clue.id) || incoming.collected.includes(clue.id)).map(clue => clue.id),
    hypothesis: previous.confirmed ?? incoming.confirmed ?? incoming.hypothesis,
    confirmed: previous.confirmed ?? incoming.confirmed,
  }
}

export function nearestEvidence(point: Point, area: Area, state: JournalState, reach = 1.75) {
  let nearest: typeof clues[number] | undefined
  for (const clue of clues) {
    if (clue.area !== area || state.collected.includes(clue.id)) continue
    const distance = Math.hypot(point.x - clue.point.x, point.z - clue.point.z)
    if (distance > reach) continue
    nearest = clue
    reach = distance
  }
  return nearest
}

function checksum(payload: JournalState) {
  let hash = 2166136261
  const canonical = JSON.stringify([caseFile.id, payload.collected, payload.hypothesis, payload.confirmed])
  for (let i = 0; i < canonical.length; i += 1) hash = Math.imul(hash ^ canonical.charCodeAt(i), 16777619)
  return (hash >>> 0).toString(16).padStart(8, '0')
}

export function encodeJournal(payload: JournalState) {
  return { schemaVersion: 1, caseId: caseFile.id, payload, integrityHash: checksum(payload) }
}

export function decodeJournal(raw: unknown): JournalState | undefined {
  if (!raw || typeof raw !== 'object') return
  const envelope = raw as Record<string, unknown>
  if (envelope.schemaVersion !== 1 || envelope.caseId !== caseFile.id ||
      !envelope.payload || typeof envelope.payload !== 'object') return
  const { collected, hypothesis, confirmed } = envelope.payload as Record<string, unknown>
  if (!Array.isArray(collected) || collected.length > clues.length ||
      !collected.every(knownClue) || new Set(collected).size !== collected.length ||
      (hypothesis !== null && !knownSpecies(hypothesis)) ||
      (confirmed !== null && !knownSpecies(confirmed))) return
  const state: JournalState = { collected, hypothesis, confirmed }
  if (confirmed && (confirmed !== hypothesis || !assess(state, confirmed).supported)) return
  return envelope.integrityHash === checksum(state) ? state : undefined
}

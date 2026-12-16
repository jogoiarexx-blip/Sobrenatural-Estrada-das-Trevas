import { seededRandom } from '../data/random'
import { contactIds, contacts, factions, nearestContact, score } from '../network/relations'
import type { ContactId, Relations } from '../network/relations'
import type { Point } from '../world/training-ground'
import type { Campaign } from './campaign'

export const pactTitle = 'O pacto das cartas'
export const boxes = {
  mailWest: { x: -7.5, z: -24, name: 'Malote oeste' },
  mailEast: { x: 7.5, z: -24, name: 'Malote leste' },
}
export const partnerSpot = { x: 8.35, z: -25.45 }
export const seals = {
  mara: { mark: 'Corvo', hint: 'A patrulha marcava as rotas seguras com a ave negra da torre.' },
  ines: { mark: 'Raposa', hint: 'Revelei o lacre na chapa. Focinho fino, orelhas pontudas e uma cauda ruiva.' },
  otto: { mark: 'Cervo', hint: 'Comparei a cera com o emblema da mina. As galhadas são iguais.' },
}
export const recipients = {
  ordem: { contact: 'mara', city: 'blackwood', choice: 'Publicar a rota de fuga',
    news: 'A patrulha de Blackwood abriu a trilha do correio. Duas famílias já voltaram pelo bosque.' },
  veu: { contact: 'ines', city: 'silent-creek', choice: 'Ocultar os nomes das testemunhas',
    news: 'Chegaram cartas sem remetente a Silent Creek. Pela primeira vez, ninguém seguiu as testemunhas até casa.' },
  guardioes: { contact: 'otto', city: 'raven-falls', choice: 'Devolver a lista às famílias da mina',
    news: 'As famílias de Raven Falls leram os nomes na entrada da mina. O sino do último turno se calou.' },
} as const
export type Recipient = keyof typeof recipients
export type Pact = { ally: ContactId; step: 'assigned' | 'marked' | 'verified' | Recipient }
export type PactAction = { type: 'pact'; position: Point } & (
  { kind: 'assign'; ally: ContactId } | { kind: 'stamp' } |
  { kind: 'compare'; slot: number } | { kind: 'settle'; recipient: Recipient }
)

function recipient(value: unknown): value is Recipient {
  return typeof value === 'string' && Object.hasOwn(recipients, value)
}
export const ending = (p?: Pact) => p && recipient(p.step) ? recipients[p.step] : undefined
export const fieldAlly = (p?: Pact) => ending(p) ? undefined : p?.ally
export function validPact(raw: unknown, relations?: Relations): raw is Pact {
  if (!raw || typeof raw !== 'object' || !relations) return false
  const { ally, step } = raw as Pact
  return contactIds.includes(ally) && !!relations.trusted[ally] && (recipient(step) ||
    (relations.active?.hunter !== ally && (step === 'assigned' || step === 'marked' || step === 'verified')))
}

export function canAssign(r: Relations, ally: ContactId, point: Point) {
  return contactIds.includes(ally) && !!r.trusted[ally] && r.active?.hunter !== ally &&
    !!point && Number.isFinite(point.x) && Number.isFinite(point.z) &&
    (r.recruits.includes(ally) || nearestContact(point, 2.8) === ally)
}
export const pactTarget = (p?: Pact) => !p ? 'mara' : ending(p) ? undefined :
  p.step === 'assigned' ? 'mailWest' : 'mailEast'
export function atBox(p?: Pact, point?: Point) {
  const target = pactTarget(p)
  if (!point || !target || target === 'mara') return false
  const box = boxes[target]
  return Math.hypot(box.x - point.x, box.z - point.z) <= 2.8
}
export function pactGoal(p?: Pact) {
  if (!p) return 'Fale com Mara na saída de Blackwood ou chame um recruta pela Rede (V), a pé.'
  if (p.step === 'assigned') return 'Examine o malote oeste da Rodovia 17 a pé (E).'
  if (p.step === 'marked') return 'Compare as cartas com ' + contacts[p.ally].name + ' no malote leste (E).'
  return ending(p)?.news ?? 'Escolha quem recebe a carta no malote leste (E).'
}

export function envelopes(seed: number, ally: ContactId) {
  const random = seededRandom(seed ^ 0x71fd53)
  const stamp = 10 + Math.floor(random() * 89)
  const slot = Math.floor(random() * 3)
  const other = contactIds[(contactIds.indexOf(ally) + 1) % contactIds.length]!
  const letters = [0, 1, 2].map(i => ({
    number: i === (slot + 1) % 3 ? stamp + 1 : stamp,
    mark: seals[i === (slot + 2) % 3 ? other : ally].mark,
  }))
  return { stamp, slot, letters }
}

export function pactReward(r: Relations, id: Recipient): Relations {
  const rival = factions[id].rival
  const region = contacts[recipients[id].contact].region
  return { ...r, regions: { ...r.regions, [region]: score(r.regions[region], 12) },
    factions: { ...r.factions, [id]: score(r.factions[id], 12), [rival]: score(r.factions[rival], -6) } }
}

export function applyPact(state: Campaign, action: PactAction): Campaign {
  const { pact, relations } = state
  if (!relations) return state
  if (action.kind === 'assign') {
    if (pact || !canAssign(relations, action.ally, action.position)) return state
    return { ...state, pact: { ally: action.ally, step: 'assigned' } }
  }
  if (!pact || !atBox(pact, action.position)) return state
  const ally = pact.ally
  if (action.kind === 'stamp' && pact.step === 'assigned') return { ...state, pact: { ally, step: 'marked' } }
  if (action.kind === 'compare' && pact.step === 'marked' && action.slot === envelopes(state.seed, ally).slot)
    return { ...state, pact: { ally, step: 'verified' } }
  if (action.kind === 'settle' && pact.step === 'verified' && recipient(action.recipient))
    return { ...state, pact: { ally, step: action.recipient }, relations: pactReward(relations, action.recipient) }
  return state
}

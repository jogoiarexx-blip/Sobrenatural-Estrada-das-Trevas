import { fieldNotes } from '../hunts/traces'
import { seededRandom } from '../data/random'
import { huntSites } from '../hunts/catalog'
import type { HuntSite, Sign } from '../hunts/catalog'
import type { SpeciesId } from '../investigation/case-file'

const alternatives = {
  fantasma: { x: 8, z: -119 },
  vampiro: { x: -8.5, z: -240 },
  lobisomem: { x: 7.5, z: -313 },
  demonio: { x: 8.5, z: -267 },
  wendigo: { x: 8, z: -501 },
}
const ghostSigns: readonly [Sign, Sign] = [
  { at: { x: 15, z: -117 }, kind: 'frost', text: 'A geada se desfaz e reaparece em outro ponto. O ar continua quente.' },
  { at: { x: 25, z: -115 }, kind: 'key', text: 'A chave do quarto 12 está coberta pelo mesmo gelo do pátio.' },
]

export const fixedPayout = { fantasma: 35000, vampiro: 65000, lobisomem: 85000, demonio: 140000, wendigo: 100000 }
const events = [
  { kind: 'radio', title: 'Chamado no rádio', action: 'Verificar rádio', detail: 'Uma mensagem gravada corrobora o segundo indício.' },
  { kind: 'bag', title: 'Bagagem no acostamento', action: 'Examinar bagagem', detail: 'Entre os pertences há um registro que corrobora o segundo indício.' },
  { kind: 'note', title: 'Relato na rodovia', action: 'Ler relato', detail: 'Um caçador deixou uma anotação que confirma o segundo indício.' },
] as const

export interface Contract {
  id: string
  site: HuntSite
  seed: number
  payout: number
  event: typeof events[number]
  anchor: SpeciesId
}

export function generateContract(seed: number, sequence: number): Contract {
  let mixed = seed ^ Math.imul(sequence, 0x9e3779b9)
  mixed = Math.imul(mixed ^ (mixed >>> 16), 0x21f0aaad)
  mixed = Math.imul(mixed ^ (mixed >>> 15), 0x735a2d97)
  const random = seededRandom(mixed ^ (mixed >>> 15))
  const source = huntSites[Math.floor(random() * huntSites.length)]!
  const event = events[Math.floor(random() * events.length)]!
  const [first, second] = source.signs ?? ghostSigns
  const clues = random() < 0.5
    ? [first, second] as const
    : [{ ...first, at: second.at }, { ...second, at: first.at }] as const
  const risk = 85 + Math.floor(random() * 41)
  const id = `blackwood-${(seed >>> 0).toString(16)}-${sequence}`
  return {
    id, seed, anchor: source.species, payout: Math.round(fixedPayout[source.species] * risk / 100),
    site: {
      ...source,
      title: `Contrato ${sequence} · ${source.title}`,
      threat: risk / 100,
      signs: [...clues, { at: alternatives[source.species], kind: event.kind, text: fieldNotes[source.species].alternate }],
    },
    event,
  }
}

export function hasProof(mask: number) {
  return (mask & 1) !== 0 && (mask & 6) !== 0
}

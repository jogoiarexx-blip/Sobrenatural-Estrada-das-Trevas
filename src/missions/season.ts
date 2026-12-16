import { investigateMoon, validMoon } from './moon'
import type { MoonStage, MoonAction } from './moon'
import { distance } from '../hunts/catalog'
import type { HuntSite } from '../hunts/catalog'
import type { Point } from '../world/training-ground'
import type { Destination } from '../world/region/roads'
import type { Campaign } from './campaign'
import { emptyRelations } from '../network/relations'
import { awardHunt } from '../progression/progression'
import type { HuntActivity } from '../progression/progression'

export interface Season {
  step: number
  clues: number
  moon?: MoonStage
  witness?: 'guardioes' | 'ordem'
  map?: 'veu' | 'ordem'
}
export const opening: Season = { step: 0, clues: 0 }
export type StoryAction =
  | MoonAction
  | { kind: 'report'; step: number; position?: Point; choice?: string }
  | { kind: 'sign'; step: number; sign: number }
  | { kind: 'clear'; step: number; activity?: HuntActivity }

interface Scene {
  chapter: number
  title: string
  line: string
  goal: string
  gps: Destination
  at?: Point
  fixed?: 'wendigo' | 'fantasma'
  choices?: [string, string][]
  hunt?: HuntSite
}

export const scenes: Scene[] = [
  { chapter: 1, title: 'Ruído na Estrada', gps: 'motel', at: { x: 19, z: -123 },
    line: 'Jim — O rádio está desligado. Então quem acabou de pedir socorro?',
    goal: 'Entre no carro com F e siga pela Rodovia 17. Leia o boletim na entrada do Motel Alvorada com N ou entre e examine a cópia à esquerda do balcão com E.' },
  { chapter: 2, title: 'Vozes de Blackwood', gps: 'cabana', fixed: 'wendigo',
    line: 'Sam — Três desaparecidos. A voz do rádio é de uma menina que sumiu perto da cabana.',
    goal: 'Na clareira da Cabana da Trilha, use B nos dois vestígios. Inicie a caçada, resgate a vítima e vença o Wendigo. Volte a N.' },
  { chapter: 3, title: 'O Quarto 12', gps: 'motel', fixed: 'fantasma',
    line: 'Bob — Ela desenhou um círculo partido. Já vi esse sinal na chave do quarto 12.',
    goal: 'Investigue o motel com I, confirme o diagnóstico no diário e purifique o vínculo no pátio com B. Decida quem recebe o relato.',
    choices: [['guardioes', 'Ocultar o nome da vítima · Guardiões +10'], ['ordem', 'Entregar o depoimento · Ordem +10']] },
  { chapter: 4, title: 'A Lua de Silent Creek', gps: 'farm', at: { x: 21, z: -856 },
    line: 'Sam — O último telefonema do quarto foi para a Fazenda Holloway. Na gravação, alguém arrasta correntes.',
    goal: 'Examine a corrente junto à entrada da fazenda, a pé. Use N para recolher a pista.' },
  { chapter: 4, title: 'A Lua de Silent Creek', gps: 'church',
    line: 'Jim — A corrente abriu por dentro. E essas pegadas seguem até as lápides.',
    goal: 'Da igreja, avance cerca de 40 m rumo a Raven Falls pelo lado do cemitério. Procure dois vestígios com B.',
    hunt: { species: 'lobisomem', title: 'A Lua de Silent Creek', location: 'Cemitério', color: 0xb28a62,
      start: { x: -14, z: -1001 }, device: { x: -18, z: -1000 }, spawns: [{ x: -14, z: -1006 }],
      signs: [{ at: { x: -10, z: -999 }, kind: 'tracks', text: 'As marcas de botas terminam onde começam as patas.' },
        { at: { x: -15, z: -1005 }, kind: 'badge', text: 'Entre os pelos há um crachá do turno da mina.' }] } },
  { chapter: 5, title: 'Sangue na Mina', gps: 'mine',
    line: 'Bob — O dono do crachá morreu há onze anos. Ontem ele bateu o ponto.',
    goal: 'Vá ao pátio do Arquivo da Mina em Raven Falls. Examine os vestígios com B, resgate o mineiro e desfaça o ninho.',
    hunt: { species: 'vampiro', title: 'Sangue na Mina', location: 'Arquivo da Mina', color: 0x983d56,
      start: { x: -15, z: -1479 }, survivor: 'miner', victim: { x: -11, z: -1476 }, device: { x: -18, z: -1482 }, spawns: [{ x: -20, z: -1477 }, { x: -12, z: -1484 }],
      signs: [{ at: { x: -10, z: -1478 }, kind: 'ledger', text: 'Dois mineiros sem pulso assinaram a folha de presença.' },
        { at: { x: -17, z: -1484 }, kind: 'voice', text: 'O gravador repete uma confissão com a voz de Bob.' }] } },
  { chapter: 6, title: 'Vozes Emprestadas', gps: 'church',
    line: 'Bob — Nunca fiz essa confissão. Escutem o sino no fundo. É o da Igreja da Colina.',
    goal: 'Volte ao pátio da igreja em Silent Creek. Registre duas pistas com B, proteja o hospedeiro e conclua o banimento.',
    hunt: { species: 'demonio', title: 'Vozes Emprestadas', location: 'Igreja da Colina', color: 0xa679cf,
      start: { x: -15, z: -961 }, device: { x: -19, z: -964 }, spawns: [{ x: -13, z: -965 }],
      signs: [{ at: { x: -10, z: -960 }, kind: 'seal', text: 'Na poeira, um círculo partido cerca o nome do sacristão.' },
        { at: { x: -17, z: -965 }, kind: 'voice', text: 'O sino está sem badalo. O som vem do próprio sacristão.' }] } },
  { chapter: 6, title: 'Vozes Emprestadas', gps: 'church',
    line: 'Inês — Sou da Sociedade do Véu. O sacristão guardava o mapa dos selos. O branco na trilha é o guardião do primeiro.',
    goal: 'Escolha quem ficará com o mapa após o confronto.',
    choices: [['veu', 'Confiar o mapa a Inês · Véu +10'], ['ordem', 'Enviar uma cópia a Mara · Ordem +10']] },
  { chapter: 7, title: 'A Última Trilha', gps: 'cabana',
    line: 'Jim — A voz voltou. Desta vez é a minha. Se eu pedir que vocês me deixem lá, não acreditem.',
    goal: 'Cerca de 35 m antes da cabana, vindo do motel, procure os sinais à direita da rodovia. Resgate a vítima e reacenda a luz quando o gelo voltar.',
    hunt: { species: 'wendigo', boss: true, title: 'Wendigo Branco', location: 'Trilha de Blackwood', color: 0xe2faff,
      start: { x: 10, z: -473 }, victim: { x: 13, z: -477 }, device: { x: 12, z: -471 }, spawns: [{ x: 9, z: -467 }],
      signs: [{ at: { x: 7, z: -471 }, kind: 'frost', text: 'O gelo forma um círculo partido no asfalto.' },
        { at: { x: 11, z: -477 }, kind: 'pulse', text: 'Sob o gelo, uma segunda pulsação acompanha a primeira.' }] } },
]

export function ending(s: Season) {
  if (s.witness === 'guardioes' && s.map === 'veu') return 'Equilíbrio • A menina reconhece o traço que faltava no mapa. Inês fecha o selo sem revelar o nome dela.'
  if (s.map !== s.witness) return 'Aliança • Duas redes reúnem as metades do círculo. Ao amanhecer, as três cidades voltam a se falar.'
  return 'Silêncio • A Ordem fecha a trilha e perde contato com a patrulha. No rádio de Jim, uma última voz pede carona.'
}

export function validSeason(s: Season, state: Campaign) {
  return !!s && Number.isInteger(s.step) && s.step >= 0 && s.step <= scenes.length && validMoon(s) &&
    Number.isInteger(s.clues) && s.clues >= 0 && s.clues <= (scenes[s.step]?.hunt ? 3 : 0) &&
    (s.step < 2 || state.fixedPaid.includes('wendigo')) && (s.step < 3 || state.fixedPaid.includes('fantasma')) &&
    (s.step < 3 ? s.witness === undefined : s.witness === 'ordem' || s.witness === 'guardioes') &&
    (s.step < 8 ? s.map === undefined : s.map === 'ordem' || s.map === 'veu')
}

export function advance(state: Campaign, action: StoryAction): Campaign {
  const s = state.season ?? opening
  const scene = scenes[s.step]
  if (!scene || s.step !== action.step) return state
  if (action.kind === 'moon') return investigateMoon(state, s, action)
  const season = { ...s, step: s.step + 1, clues: 0 }
  if (scene.hunt) {
    if (action.kind === 'sign' && (action.sign === 0 || action.sign === 1)) {
      const clues = s.clues | (1 << action.sign)
      return clues === s.clues ? state : { ...state, season: { ...s, clues } }
    }
    if (action.kind !== 'clear' || s.clues !== 3) return state
    return { ...state, season, progression: awardHunt(state.progression, scene.hunt.species, action.activity, false) }
  }
  if (action.kind !== 'report' || (scene.fixed && !state.fixedPaid.includes(scene.fixed)) ||
      (scene.at && !(action.position && distance(scene.at, action.position) <= 6))) return state
  if (!scene.choices) return { ...state, season }
  const id = action.choice
  if (id !== 'guardioes' && id !== 'ordem' && id !== 'veu') return state
  if (s.step === 2 && id !== 'veu') season.witness = id
  else if (s.step === 7 && id !== 'guardioes') season.map = id
  else return state
  const relations = state.relations ?? emptyRelations
  const factions = { ...relations.factions, [id]: Math.min(100, (relations.factions[id] ?? 0) + 10) }
  return { ...state, season, relations: { ...relations, factions } }
}

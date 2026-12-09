import type { Landmark } from '../world/blackwood/layout'
import type { Point } from '../world/training-ground'

export const caseFile = {
  id: 'quarto-12',
  title: 'O Quarto 12',
  opening: 'O Motel Alvorada interditou o quarto 12 depois de uma madrugada de interferências. Compare uma manifestação com um possível vínculo para registrar o diagnóstico.',
} as const

export const speciesIds = ['fantasma', 'vampiro', 'lobisomem', 'demonio', 'wendigo'] as const
export type SpeciesId = typeof speciesIds[number]
export type Area = 'outdoor' | Landmark['id']
export type Tool = 'inspect' | 'emf'
export type EvidenceKind = 'manifestation' | 'anchor' | 'lead'

export const toolNames: Record<Tool, string> = {
  inspect: 'Inspeção',
  emf: 'Detector EMF',
}

export const evidenceNames: Record<EvidenceKind, string> = {
  manifestation: 'Manifestação',
  anchor: 'Vínculo',
  lead: 'Relato inconclusivo',
}

export const bestiary: Record<SpeciesId, { name: string; signs: string; response: string }> = {
  fantasma: {
    name: 'Fantasma',
    signs: 'Interferência localizada, queda de temperatura e repetição vinculada a um objeto ou lugar.',
    response: 'Identifique o objeto de vínculo e investigue sua origem para interromper a manifestação.',
  },
  vampiro: {
    name: 'Vampiro',
    signs: 'Desaparecimentos noturnos em série, abrigo recorrente e indícios de alimentação.',
    response: 'Localize o ninho e identifique a rota de fuga antes de confrontar a criatura.',
  },
  lobisomem: {
    name: 'Lobisomem',
    signs: 'Pegadas alternadas, marcas de garras e relatos associados ao ciclo lunar.',
    response: 'Confirme o ciclo das aparições e prepare a contramedida de prata prevista no bestiário.',
  },
  demonio: {
    name: 'Demônio',
    signs: 'Interferência acompanhada de alteração de voz, quebra de selos ou sinais de possessão.',
    response: 'Confirme a presença de um hospedeiro e preserve uma rota de proteção para a vítima.',
  },
  wendigo: {
    name: 'Wendigo',
    signs: 'Vozes imitadas, sumiços em trilhas e marcas profundas em troncos acima da linha dos olhos.',
    response: 'Distingua a imitação de um pedido de socorro e identifique a rota de retorno.',
  },
}

export interface Clue {
  id: string
  area: Area
  point: Point
  name: string
  location: string
  text: string
  tool: Tool
  kind: EvidenceKind
  supports: readonly SpeciesId[]
}

export const clues = [
  {
    id: 'bilhete-trilha', area: 'outdoor', point: { x: -1.7, z: 5.6 },
    name: 'Bilhete no acostamento', location: 'Ponto de partida, à esquerda da rodovia',
    text: 'Um motorista anotou ter ouvido uivos atrás do motel. O bilhete não registra hora, pegadas ou testemunhas. Trate o relato como ponto de partida.',
    tool: 'inspect', kind: 'lead', supports: [],
  },
  {
    id: 'motel-emf', area: 'motel', point: { x: -1.15, z: -0.7 },
    name: 'Pulso na recepção', location: 'Motel Alvorada, interior da recepção',
    text: 'O pulso reaparece no mesmo intervalo, mesmo com a caixa de energia desligada. A leitura é uma assinatura de manifestação localizada.',
    tool: 'emf', kind: 'manifestation', supports: ['fantasma', 'demonio'],
  },
  {
    id: 'posto-termico', area: 'posto', point: { x: 0.95, z: -0.5 },
    name: 'Relatório térmico', location: 'Posto Pinheiro, no corredor do balcão',
    text: 'A manutenção registrou uma queda brusca e repetida de temperatura no quarto 12, restrita ao horário do apagão. O relatório substitui a leitura direta da manifestação.',
    tool: 'inspect', kind: 'manifestation', supports: ['fantasma', 'wendigo'],
  },
  {
    id: 'motel-chave', area: 'outdoor', point: { x: 27, z: -123.8 },
    name: 'Chave do quarto 12', location: 'Motel Alvorada, junto à fachada a leste da porta',
    text: 'A chave tem uma plaqueta de latão com as iniciais da antiga hóspede. O registro da recepção associa o objeto à repetição da madrugada.',
    tool: 'inspect', kind: 'anchor', supports: ['fantasma'],
  },
  {
    id: 'cabana-duplicata', area: 'cabana', point: { x: 0.75, z: 1.25 },
    name: 'Duplicata do recibo', location: 'Cabana da Trilha, perto da mesa central',
    text: 'O recibo de devolução identifica a mesma chave e a mesma hóspede. A cópia documenta o vínculo mesmo se a chave original passar despercebida.',
    tool: 'inspect', kind: 'anchor', supports: ['fantasma'],
  },
] as const satisfies readonly Clue[]

export type ClueId = typeof clues[number]['id']

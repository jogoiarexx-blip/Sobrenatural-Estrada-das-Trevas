import type { SpeciesId } from '../investigation/case-file'
import type { Point } from '../world/training-ground'

export interface Sign {
  at: Point
  text: string
}

export interface HuntSite {
  species: SpeciesId
  title: string
  location: string
  start: Point
  device: Point
  victim?: Point
  survivor?: 'miner'
  boss?: boolean
  threat?: number
  spawns: readonly Point[]
  signs?: readonly [Sign, Sign, Sign?]
  color: number
}

export const huntSites: readonly HuntSite[] = [
  {
    species: 'fantasma', title: 'O Quarto 12', location: 'Pátio à frente do Motel Alvorada',
    start: { x: 22, z: -119 }, device: { x: 27, z: -123.8 },
    spawns: [{ x: 28, z: -118 }], color: 0x8dcee8,
  },
  {
    species: 'vampiro', title: 'O Ninho da Rodovia', location: 'À esquerda da rodovia, antes do Posto Pinheiro',
    start: { x: -17, z: -237 }, device: { x: -22, z: -241 },
    spawns: [{ x: -19, z: -244 }, { x: -25, z: -238 }], color: 0xac526a,
    signs: [
      { at: { x: -13, z: -235 }, text: 'Marcas de mordida em duas presas abandonadas.' },
      { at: { x: -15.5, z: -240 }, text: 'Registro noturno confirma o retorno dos dois ao ninho.' },
    ],
  },
  {
    species: 'lobisomem', title: 'Rastros de Lua', location: 'Campo à direita da rodovia, ao sul da praça',
    start: { x: 12, z: -311 }, device: { x: 15, z: -313 },
    spawns: [{ x: 11, z: -320 }], color: 0x967850,
    signs: [
      { at: { x: 9, z: -307.5 }, text: 'Pegadas humanas mudam para marcas de quatro patas.' },
      { at: { x: 10, z: -314 }, text: 'Testemunho de transformação durante a patrulha noturna.' },
    ],
  },
  {
    species: 'demonio', title: 'O Selo da Praça', location: 'Borda sul da praça de Blackwood, à direita da rodovia',
    start: { x: 19, z: -269 }, device: { x: 20, z: -271 },
    spawns: [{ x: 22.7, z: -271.2 }], color: 0x986aad,
    signs: [
      { at: { x: 15, z: -265 }, text: 'O símbolo do piso foi quebrado de dentro para fora.' },
      { at: { x: 16, z: -270 }, text: 'A testemunha reconhece a voz alterada do hospedeiro.' },
    ],
  },
  {
    species: 'wendigo', title: 'Vozes de Blackwood', location: 'Clareira diante da Cabana da Trilha',
    start: { x: 13, z: -498 }, device: { x: 16, z: -496 }, victim: { x: 19, z: -503 },
    spawns: [{ x: 10, z: -491 }], color: 0x87917b,
    signs: [
      { at: { x: 9, z: -495 }, text: 'Garras altas no tronco que margeia a clareira.' },
      { at: { x: 15, z: -502 }, text: 'A mesma voz de socorro ecoa de dois rumos com a mesma pausa.' },
    ],
  },
]

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)

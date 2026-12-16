import type { Trace } from './traces'
import type { SpeciesId } from '../investigation/case-file'
import type { Point } from '../world/training-ground'

export interface Sign {
  kind: Trace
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
      { at: { x: -13, z: -235 }, kind: 'bite', text: 'Duas perfurações em cada gola. Há dois pares de pegadas saindo do abrigo.' },
      { at: { x: -15.5, z: -240 }, kind: 'ledger', text: 'Os horários se alternam. Quando um volta ferido, o outro assume a ronda.' },
    ],
  },
  {
    species: 'lobisomem', title: 'Rastros de Lua', location: 'Campo à direita da rodovia, ao sul da praça',
    start: { x: 12, z: -311 }, device: { x: 15, z: -313 },
    spawns: [{ x: 11, z: -320 }], color: 0x967850,
    signs: [
      { at: { x: 9, z: -307.5 }, kind: 'tracks', text: 'Passos humanos se tornam pegadas de quatro patas. A trilha segue reta até uma árvore.' },
      { at: { x: 10, z: -314 }, kind: 'voice', text: '“Ele se curvou, os ombros estalaram. Pulei de lado e ele passou direto.”' },
    ],
  },
  {
    species: 'demonio', title: 'O Selo da Praça', location: 'Borda sul da praça de Blackwood, à direita da rodovia',
    start: { x: 19, z: -269 }, device: { x: 20, z: -271 },
    spawns: [{ x: 22.7, z: -271.2 }], color: 0x986aad,
    signs: [
      { at: { x: 15, z: -265 }, kind: 'seal', text: 'O selo se partiu por dentro. Há círculos queimados nas pedras ao redor.' },
      { at: { x: 16, z: -270 }, kind: 'voice', text: 'Duas vozes saem da mesma garganta. A segunda termina a frase quando a marca se fecha.' },
    ],
  },
  {
    species: 'wendigo', title: 'Vozes de Blackwood', location: 'Clareira diante da Cabana da Trilha',
    start: { x: 13, z: -498 }, device: { x: 16, z: -496 }, victim: { x: 19, z: -503 },
    spawns: [{ x: 10, z: -491 }], color: 0x87917b,
    signs: [
      { at: { x: 9, z: -495 }, kind: 'bark', text: 'Três sulcos acima da cabeça. Há outros iguais no lado oposto da clareira.' },
      { at: { x: 15, z: -502 }, kind: 'voice', text: '“Aqui… me ajude.” A frase volta do outro lado, com a mesma tosse e a mesma pausa.' },
    ],
  },
]

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)

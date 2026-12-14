import type { Point } from '../world/training-ground'
import type { Campaign } from './campaign'

export const galleryTitle = 'A voz sob os trilhos'
export const galleryNotes = {
  cart: 'Vagonete 08 • A alavanca de freio bate duas vezes no trilho. A segunda pancada deixa uma marca menor.',
  panel: 'Painel da galeria • O sino da colina entrou na linha de retorno. O som grave veio antes do agudo.',
  desk: 'Fita B • Duas pancadas. Um sino grave e outro agudo. A voz de Bob diz “Fui eu que os chamei”. Ao fundo, o próprio Bob pergunta quem está falando.',
}
export const galleryGoals = {
  offered: 'Entre na Galeria do Eco. Examine o vagonete amarelo à esquerda e o painel azul à direita com E.',
  cart: 'Procure o painel azul na parede direita da galeria.',
  panel: 'Confira as marcas no vagonete amarelo perto da entrada.',
  both: 'Compare os dois registros na mesa de escuta no fundo da galeria.',
  resolved: 'A voz na fita imita Bob. O sino liga a mina à Igreja da Colina.',
}
export type GalleryStage = Exclude<keyof typeof galleryGoals, 'offered'>
export type GallerySite = keyof typeof galleryNotes
export const tapes = [
  { id: 'A', knocks: 1, ascending: true },
  { id: 'B', knocks: 2, ascending: true },
  { id: 'C', knocks: 2, ascending: false },
] as const

export type GalleryAction = {
  type: 'gallery'; room: string; position: Point; site: GallerySite; tape?: string
}
export function validGallery(value: unknown): value is GalleryStage {
  return value === 'cart' || value === 'panel' || value === 'both' || value === 'resolved'
}

export function galleryTarget(room: string | undefined, p: Point): GallerySite | undefined {
  if (room !== 'galeria') return
  if (p.x > -2.8 && Math.hypot(p.x + 2.8, p.z - 2.5) < 1.95) return 'cart'
  if (p.x < 3.6 && Math.hypot(p.x - 3.6, p.z + 1.9) < 1.95) return 'panel'
  if (p.z > -5.8 && Math.hypot(p.x, p.z + 5.8) < 2.05) return 'desk'
}

export function galleryHas(stage: GalleryStage | undefined, site: GallerySite) {
  return stage === 'resolved' || (site !== 'desk' && (stage === site || stage === 'both'))
}

export function applyGallery(state: Campaign, command: GalleryAction): Campaign {
  const { site, room, position, tape } = command
  if (!site || galleryTarget(room, position) !== site || galleryHas(state.gallery, site)) return state
  if (site !== 'desk') {
    if (tape !== undefined) return state
    return { ...state, gallery: state.gallery ? 'both' : site }
  }
  if (state.gallery !== 'both' || tape !== 'B') return state
  return { ...state, gallery: 'resolved' }
}

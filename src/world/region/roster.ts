import { dailyMinute } from '../environment/cycle'

export const staff = {
  lia: {
    name: 'Lia Nunes', role: 'Bilheteira', hours: '06h–21h', room: 'estacao', point: { x: .94, z: -4.71 },
    tint: 0x395974, hair: 0x2c2324, skin: 0xd29e73, trim: 0xffcc7a,
    start: 6, end: 21, walkX: -26, walkZ: -1440, speed: 1.48,
  },
  bento: {
    name: 'Bento Luz', role: 'Arquivista', hours: '18h–06h', room: 'arquivo-mina', point: { x: .91, z: -4.5 },
    tint: 0x995637, hair: 0xafa292, skin: 0xaa6d51, trim: 0xadc3c3,
    start: 18, end: 6, walkX: -23, walkZ: -1482, speed: .9,
  },
  nara: {
    name: 'Nara Reis', role: 'Técnica de som', hours: '07h–16h', room: 'galeria', point: { x: 1, z: -7.83 },
    tint: 0x305b62, hair: 0x352222, skin: 0xa66948, trim: 0xfbd785,
    start: 7, end: 16, walkX: -25, walkZ: -1512, speed: 1.25,
  },
  ivo: {
    name: 'Ivo Dias', role: 'Vigia da mina', hours: '19h–04h', room: 'galeria', point: { x: 1, z: -7.83 },
    tint: 0x82402c, hair: 0x948575, skin: 0xd0a281, trim: 0xffb44b,
    start: 19, end: 4, walkX: -24, walkZ: -1507, speed: .82,
  },
} as const
export type Worker = keyof typeof staff
export const workerIds = Object.keys(staff) as Worker[]
export function routine(id: Worker, minute: number) {
  const { start, end } = staff[id]
  const hour = Math.floor(dailyMinute(minute) / 60)
  if (start < end ? hour >= start && hour < end : hour >= start || hour < end) return 'desk'
  if (hour === start - 1 || hour === end) return 'round'
  return 'rest'
}

export function atDesk(room: string | undefined, minute: number) {
  if (!room) return
  return workerIds.find(id => staff[id].room === room && routine(id, minute) === 'desk')
}

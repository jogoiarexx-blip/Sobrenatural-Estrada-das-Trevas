import { dailyMinute } from '../environment/cycle'

export const staff = {
  lia: {
    name: 'Lia Nunes', role: 'Bilheteira', hours: '06h–21h', room: 'estacao', point: { x: .94, z: -4.71 },
    tint: 0x395974, hair: 0x2c2324, skin: 0xd29e73, trim: 0xffcc7a,
    start: 6, end: 21, walkX: -26, walkZ: -1440,
  },
  bento: {
    name: 'Bento Luz', role: 'Arquivista', hours: '18h–06h', room: 'arquivo-mina', point: { x: .91, z: -4.5 },
    tint: 0x995637, hair: 0xafa292, skin: 0xaa6d51, trim: 0xadc3c3,
    start: 18, end: 6, walkX: -23, walkZ: -1482,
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
  if (room !== 'estacao' && room !== 'arquivo-mina') return
  const id = room === 'estacao' ? 'lia' : 'bento'
  if (routine(id, minute) === 'desk') return id
}

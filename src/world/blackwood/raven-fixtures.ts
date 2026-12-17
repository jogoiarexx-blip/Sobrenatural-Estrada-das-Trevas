import type { LandmarkId } from './layout'
import type { Piece } from './room-fixtures'

// Static objects are packed with the room shell. The station clock is stopped at 02:17.
export function furnishRaven(id: LandmarkId, parts: Piece[], lit: Piece[]) {
  if (id === 'galeria') return furnishGallery(parts, lit)
  if (id !== 'estacao' && id !== 'arquivo-mina') return
  const oak = 0x995632, iron = 0x283439, jade = 0x356360, gold = 0xe1ad5a, paper = 0xfce7bc
  const put = (x: number, y: number, z: number, w: number, h: number, d: number, tint: number, batch = parts) =>
    batch.push({ x, y, z, w, h, d, tint })
  const station = id === 'estacao'
  const z = station ? -3.7 : -3.3, top = station ? 1.08 : .9
  const width = station ? 7.2 : 3.6, depth = station ? 1.35 : 1.8
  const face = z + depth / 2, back = station ? -5.5 : -5
  put(0, top + .041, z, width, .082, depth, oak)
  for (const h of [.13, top - .1]) put(0, h, face, width, .041, .055, gold)
  for (let i = 0; i < width / .6; i++) put(.3 + i * .6 - width / 2, top * .51, face, .55, top - .39, .041, jade)
  // Task light, paper stack, stamp.
  put(-1.29, top + .12, z, .36, .06, .27, iron)
  put(-1.29, top + .36, z, .065, .51, .065, gold)
  put(-1.29, top + .63, z, .53, .15, .32, jade)
  put(-1.29, top + .54, z, .47, .045, .28, paper, lit)
  put(.13, top + .104, face - .31, .59, .045, .41, gold)
  put(.13, top + .135, face - .31, .54, .017, .37, paper, lit)
  for (let i = 0; i < 4; i++) put(.1, top + .148, face - .39 + .052 * i, .3, .009, .018, iron)
  put(.74, top + .12, face - .43, .21, .076, .17, iron)
  put(.74, top + .22, face - .43, .088, .14, .088, 0xac3d30)
  if (station) {
    put(0, 2.67, back + .16, 2.3, 2.3, .12, iron)
    put(0, 2.67, back + .24, 1.99, 1.99, .07, gold)
    put(0, 2.67, back + .3, 1.84, 1.84, .055, paper, lit)
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6
      put(.8 * Math.sin(angle), 2.67 + .8 * Math.cos(angle), back + .35, .084, .104, .033, iron)
    }
    for (const [angle, length] of [[2.28 * Math.PI / 6, .49], [17 * Math.PI / 30, .69]] as const) {
      for (let i = 0; i < 12; i++) put(length * i / 11 * Math.sin(angle), 2.67 + length * i / 11 * Math.cos(angle),
        back + .38, .079, .079, .046, iron)
    }
    for (const side of [-1, 1]) {
      const x = side * 3.06
      put(x, 2.57, back + .18, 3.41, 1.99, .16, oak)
      put(x, 2.57, back + .29, 3.21, 1.8, .09, iron)
      for (let i = 0; i < 6; i++) {
        const y = 3.21 - i * .26
        put(x - .61, y, back + .35, 1.35 - .21 * (i % 3), .049, .03, paper)
        put(x + .97, y, back + .35, .53, .08, .03, i === 2 ? 0xf29032 : 0x7cada9, lit)
      }
      for (const seat of [.3, 2.35]) {
        put(5.1 * side, .566, seat, 2.92, .097, .92, jade)
        put(5.1 * side, .893, seat + .415, 2.94, .751, .14, oak)
        for (let i = -5; i <= 5; i++) put(5.1 * side + .246 * i, .92, seat + .5, .21, .56, .034, 0x75422e)
      }
      put(2.55 * side, 2.07, face, .099, 1.86, .105, gold)
      put(2.55 * side, 1.83, z, 1.52, 1.21, .16, iron)
      for (let i = -2; i <= 2; i++) put(2.55 * side + .26 * i, 1.88, z + .091, .147, .6, .03, gold)
    }
    put(0, 2.994, face, 5.3, .165, .16, iron)
    for (let i = -2; i <= 2; i++) put(i, 2.899, face, .69, .07, .12, 0xffba64, lit)
    return
  }
  // Shelf dividers and tab colours read from the aisle.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const h = .32 + i * .525
      put(side * 4.84, h - .24, -1, .086, .062, 4.8, iron)
      for (let k = 0; k < 9; k++) {
        const tab = side === -1 && k === 4 && i === 2
        put(side * 4.83, h, -3.08 + .52 * k, .097, .414, .47, tab ? 0xa94f31 : jade)
        put(side * 4.754, h + .046, -3.08 + .52 * k, .067, .092, .25, tab ? gold : paper, tab ? lit : parts)
      }
    }
    put(3.66 * side, 1.98, back + .17, 2.64, 1.94, .12, iron)
    for (const dx of [-.597,.597]) for (const y of [1.57, 2.41])
      put(3.66 * side + dx, y, back + .257, 1.11, .76, .066, 0x83abc2, lit)
  }
  put(0, 2.16, back + .175, 4.25, 1.92, .12, oak)
  put(0, 2.16, back + .25, 4.06, 1.74, .062, 0x554033)
  for (let i = -3; i <= 3; i++) {
    const y = 2.16 + .25 * Math.sin(i * 2)
    put(i * .536, y, back + .3, .426, .74, .032, i === 2 ? gold : paper)
    put(i * .536, y + .26, back + .335, .048, .062, .036, 0xaf3322)
    for (let k = 0; k < 3; k++) put(i * .536, y + .117 - k * .104, back + .329, .27, .025, .013, iron)
  }
  put(-.49, 1.16, -3.25, 1.06, .36, .4, iron)
  for (const x of [-.76,-.24]) {
    put(x, 1.18, -3.044, .24, .24, .06, 0xb5af9a)
    put(x, 1.18, -3, .097, .097, .051, iron)
  }
  put(-.49, 1.024, -3.038, .24, .047, .034, 0xed602d, lit)
}

// The gallery uses the same two batches as the archive. Clearance stays inside
// the collision strips along both walls, with a central path for all three hunters.
function furnishGallery(parts: Piece[], lit: Piece[]) {
  const timber = 0x754427, iron = 0x242f37, rust = 0xa75728, yellow = 0xe99d23
  const put = (x: number, y: number, z: number, w: number, h: number, d: number, tint: number, batch = parts) =>
    batch.push({ x, y, z, w, h, d, tint })
  for (const side of [-1, 1]) {
    put(.72 * side, .048, .25, .093, .06, 16.9, 0x808382)
    put(side * 4.28, 3.06, 0, .16, .16, 18, rust)
    put(side * 4.28, 2.72, 0, .1, .1, 18, iron)
    for (let i = 0; i < 12; i++) {
      const z = i * 1.5 - 8.25
      put(side * 4.49, 1.51, z, .11, 2.9, 1.49, i % 2 ? 0x534946 : 0x433f40)
      put(side * 4.35, .47, z, .32, .37 + (i % 4) * .16, 1.48, 0x453935)
    }
  }
  for (let i = 0; i < 22; i++) put(0, .016, 8.4 - .78 * i, 2.2, .03, .24, timber)
  for (const z of [-8.5, -5, -0.1, 4.65, 8.6]) {
    put(0, 4, z, 9.3, .41, .36, timber)
    put(0, 3.73, z, 1.6, .19, .52, iron)
    put(0, 3.61, z, 1.42, .08, .38, 0xffde95, lit)
    for (const side of [-1, 1]) {
      put(4.4 * side, 2, z, .37, 4, .39, timber)
      put(4.4 * side, .51, z, .45, .14, .46, iron)
      put(4.4 * side, 3.31, z, .45, .21, .46, iron)
      put(3.96 * side, 3.73, z, 1.17, .34, .37, timber)
    }
  }
  // Ore cart. Two dents and bright metal on the broken brake.
  for (const y of [.32, .98]) put(-3.58, y, 2.5, 1.64, .13, 2.53, iron)
  for (const z of [1.63, 3.37]) {
    put(-2.78, .27, z, .14, .47, .47, iron)
    put(-2.68, .27, z, .08, .17, .17, rust)
    put(-2.77, .68, z, .09, .65, .1, yellow)
  }
  for (let i = 0; i < 10; i++)
    put(-3.91 + (i % 2) * .65, 1, 1.62 + Math.floor(i / 2) * .43, .62, .18 + (i % 3) * .15, .46, 0x403834)
  put(-2.77, 1.24, 2.5, .09, .62, .12, iron)
  put(-2.77, 1.58, 2.5, .13, .12, .35, yellow, lit)
  for (const d of [-1, 1]) put(-2.75, .67, 2.5 + d * .155, .07, .14 - d * .035, .09, 0xffd994, lit)
  // Signal cabinet, two gauges and a parallel set of indicator lamps.
  for (const z of [-2.43, -1.37]) {
    put(3.56, 1.51, z, .09, .84, .87, iron)
    put(3.49, 1.55, z, .06, .54, .64, 0x59d2ff, lit)
    for (let i = 0; i < 4; i++) {
      put(3.44, 1.33 + .048 * i, z + .135 * i - .19, .05, .12 + .096 * i, .087, iron)
      put(3.51, .85, z + .18 * i - .28, .1, .09, .09, i % 2 ? 0xee8b31 : 0x65faff, lit)
    }
  }
  put(4.2, 2.19, -1.9, 1.25, .095, 2.48, 0x489fee, lit)
  // End of the drift, sealed gate and listening desk.
  put(0, 1.83, -8.85, 3.6, 3.66, .19, 0x161b23)
  for (let i = -3; i <= 3; i++) put(i * .52, 1.83, -8.72, .085, 3.66, .093, 0x62554c)
  for (const y of [.51, 2.94]) put(0, y, -8.64, 3.6, .135, .11, rust)
  put(0, .96, -6.5, 4.02, .09, 1.42, timber)
  put(-.4, 1.28, -6.38, 1.95, .55, .47, iron)
  for (let i = 0; i < 3; i++) {
    const x = -1.01 + i * .6
    put(x, 1.3, -6.11, .48, .38, .095, 0xbbab8f)
    for (const dx of [-.112, .112]) put(x + dx, 1.32, -6.04, .14, .14, .06, iron)
    put(x, 1.17, -6.04, .25, .04, .065, 0xff7441, lit)
  }
  put(1.33, 1.022, -6.12, .54, .04, .4, 0xffefc7, lit)
}

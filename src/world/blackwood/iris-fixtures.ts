import { plates, tripod } from '../../missions/negatives'
import type { Plate } from '../../missions/negatives'
import type { Piece } from './room-fixtures'

const walnut = 0x5d3126, ebony = 0x221f26, copper = 0xbb794d, paper = 0xf2e1bf
const cold = 0x86ddee, pearl = 0xfff5c8, ruby = 0xcf3829
const append = (solid: Piece[]) => (x: number, y: number, z: number, w: number, h: number, d: number, tint: number, batch = solid) =>
  batch.push({ x, y, z, w, h, d, tint })

// Only the near room owns these parts. Hidden images live at the end of the
// existing light buffer, so the viewfinder needs neither a second scene nor a render target.
export function furnishIris(solid: Piece[], lit: Piece[], emulsion: Piece[]) {
  const add = append(solid)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      add(side * (1.67 + .44 * i), 1.87, -6.23 + i % 2 * .08, .45, 3.7, .19, i % 2 ? 0x591e28 : 0x842834)
    }
    for (const z of [-4.8, -.2, 4.2]) {
      add(side * 5.31, 2.29, z, .18, .87, .39, ebony)
      add(side * 5.18, 2.29, z, .14, .63, .28, ruby, lit)
    }
    add(side * 1.15, .025, 1.83, .065, .03, 3.5, copper)
  }
  add(0, .012, 1.83, 2.4, .02, 3.58, 0x612332)
  // Brass bellows camera on a wooden stand.
  const z = tripod.z
  for (const x of [-.29, .29]) {
    add(x, .7, z, .105, 1.02, .12, walnut)
    add(x, .47, z, .13, .1, .14, copper)
  }
  add(0, .7, z - .29, .09, 1.02, .09, walnut)
  add(0, 1.24, z, .87, .12, .69, walnut)
  add(0, 1.57, z, .72, .57, .56, ebony)
  for (let i = 0; i < 6; i++) add(0, 1.58, z - .24 + i * .095, .79, .58, .036, 0x562933)
  add(0, 1.57, z + .31, .8, .62, .08, copper)
  add(0, 1.57, z + .36, .64, .45, .04, 0x508485, lit)
  add(0, 1.57, z + .39, .51, .3, .02, ebony)
  add(.28, 1.94, z, .105, .15, .11, pearl, lit)
  // Drying line of contact prints and three developing trays.
  add(4.71, 2.28, 3.39, .035, .035, 4.6, copper)
  for (let i = 0; i < 6; i++) {
    const az = 1.77 + i * .64
    add(4.73, 1.98, az, .03, .63, .5, paper)
    add(4.7, 2.01, az, .018, .47, .41, i % 2 ? 0x243644 : 0x734740)
    add(4.69, 2.29, az, .05, .14, .06, copper)
  }
  for (const az of [2.15, 3.4, 4.65]) {
    add(4.72, .94, az, .82, .14, 1, paper)
    add(4.72, 1.017, az, .71, .025, .9, 0x6f2829)
    add(4.72, 1.035, az, .42, .01, .65, paper)
  }
  // Each plate has an ordinary subject and a second, luminous exposure.
  for (const plate of plates) composePlate(plate, solid, lit, emulsion)
}

export function composePlate(plate: Plate, solid: Piece[], lit: Piece[], emulsion: Piece[]) {
  const add = append(solid)
  const { x, z: az, id } = plate
  const mark = (dx: number, y: number, w: number, h: number, c: number, batch = lit, depth = .03) =>
    add(x + dx, y, az + depth, w, h, .022, c, batch)
  if (id === 'bust') {
    add(0, 1.23, az, .89, .67, .5, 0x213643)
    add(0, 1.59, az, .29, .34, .25, 0x9d684c)
    add(0, 1.98, az, .54, .65, .48, paper)
    add(0, 2.29, az, .58, .12, .49, ebony)
    for (const side of [-1, 1]) {
      mark(.13 * side, 2.03, .088, .045, ebony, solid, .252)
      mark(.25 * side, 1.43, .14, .13, copper, solid, .26)
    }
    for (let i = -2; i <= 2; i++) mark(i * .056, 1.64, .025, .07, pearl, emulsion, .16)
    for (let i = 0; i < 9; i++) mark(i * .051 - .2, 1.21, i % 3 ? .018 : .04, .19, pearl, emulsion, .27)
    return
  }
  add(x, 1.73, az - .14, 2.28, 2.13, .16, walnut)
  add(x, 1.73, az - .046, 2.06, 1.95, .05, copper)
  mark(0, 1.73, 1.95, 1.85, id === 'window' ? 0x20445b : 0x381e2e, lit, 0)
  if (id === 'window') {
    // Skyline and steeple behind the panes of glass.
    mark(0, 2.4, 1.94, .49, 0x315778, lit, .026)
    for (let i = -8; i <= 8; i++) {
      const h = .26 + .1 * Math.sin(4 * i) + .015 * (i + 8)
      mark(i * .113, .812 + h / 2, .114, h, 0x0d1c30, lit, .026)
    }
    mark(-.73, 1.38, .26, .69, 0x0c1c2c, lit, .034)
    for (let i = 0; i < 6; i++) mark(-.73, 1.73 + i * .057, .34 - i * .06, .058, 0x0c1c2c, lit, .034)
    mark(-.73, 1.55, .05, .108, 0xffb563, lit, .06)
    for (const dx of [-.54, .54]) mark(dx, 1.72, .043, 1.82, ebony, solid, .062)
    for (const y of [1.1, 2.21]) mark(0, y, 1.97, .048, ebony, solid, .062)
    for (let i = 4; i < 46; i++) {
      const a = i * Math.PI / 24
      mark(Math.cos(a) * .59, 1.77 + Math.sin(a) * .59, .08, .08, cold, emulsion, .095)
    }
    // Mirrored ELIAS, five rows per letter, read from the other side of the glass.
    const name = [[7,4,6,4,7], [4,4,4,4,7], [7,2,2,2,7], [2,5,7,5,5], [7,4,7,1,7]]
    name.forEach((glyph, column) => glyph.forEach((bits, row) => {
      for (let i = 0; i < 3; i++) if (bits & (1 << i))
        mark((2 - column) * .186 + (i - 1) * .043, 1.89 - row * .06, .044, .061, pearl, emulsion, .096)
    }))
  } else {
    mark(0, 2.49, 1.8, .135, 0x713429)
    for (const dx of [-.85, .85]) mark(dx, 1.73, .084, 1.65, 0x814b35)
    mark(0, 2.41, .14, .29, copper, lit, .055)
    for (let i = 0; i < 14; i++) {
      const y = 2.3 - i * .07
      const w = .55 + Math.pow(i / 14, 3) * .89
      mark(0, y, w, .073, 0xb9653a)
      mark(-w * .28, y, w * .38, .073, 0x86412c, lit, .056)
      mark(w * .33, y, w * .135, .073, 0xffc578, lit, .056)
    }
    for (const y of [2.25, 2.16, 1.49]) mark(0, y, y < 2 ? 1.14 : .64, .039, pearl, lit, .083)
    mark(0, 1.36, 1.47, .125, 0xffc578, lit, .082)
    mark(0, 1.25, 1.35, .08, ebony)
    for (const side of [-1, 1]) {
      mark(side * .16, 1.97, .14, .088, ebony, emulsion, .089)
      mark(side * .16, 1.975, .074, .05, cold, emulsion, .116)
    }
    mark(0, 1.73, .22, .24, ebony, emulsion, .094)
    mark(0, 1.73, .132, .32, ebony, emulsion, .094)
    for (let i = -3; i <= 3; i++) mark(i * .08, 1.12, .034, .35 - Math.abs(i) * .09, cold, emulsion, .076)
  }
}

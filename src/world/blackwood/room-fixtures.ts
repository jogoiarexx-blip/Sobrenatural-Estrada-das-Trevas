import type { Furnishing } from './interior-data'

export interface Piece {
  x: number
  y: number
  z: number
  w: number
  h: number
  d: number
  tint: number
}

// Coordinates for each kit are local to its collision footprint.
export function furnish(item: Furnishing, solids: Piece[], light: Piece[], running: Piece[]) {
  const { x, z, width, depth, height, color, kind } = item
  const porcelain = 0xe4dec8, steel = 0x94a6aa, dark = 0x272d30, brass = 0xd4ae6e
  const box = (dx: number, y: number, dz: number, w: number, h: number, d: number, tint: number, batch = solids) =>
    batch.push({ x: x + dx, y, z: z + dz, w, h, d, tint })
  const front = depth / 2
  if (kind === 'host') {
    box(0, .015, 0, width, .02, depth, color)
    return
  }
  if (kind === 'studio') {
    // Analog mixer, two monitor speakers, patch panel and backlit booth.
    box(0, height / 2, 0, width, height, depth, color)
    box(0, height, 0, width + .04, .085, depth, dark)
    box(0, 1.22, -.31, 2.01, .48, .43, steel)
    for (const side of [-1, 1]) {
      const u = side * 1.46
      box(u, 1.42, -.24, .72, .94, .55, 0x503326)
      box(u, 1.42, .05, .62, .83, .035, dark)
      for (const y of [1.23, 1.61]) {
        const size = y > 1.3 ? .19 : .295
        box(u, y, .08, size, size, .04, 0x626264)
        box(u, y, .11, size / 2, size / 2, .04, 0x212328)
      }
      box(side * .48, 1.27, -.08, .82, .25, .052, dark)
      box(side * .48, 1.27, -.047, .73, .16, .031, 0xffd985, light)
      box(side * .4, 1.26, -.025, .018, .15, .015, dark)
      box(side * 1.77, .5, front, .06, .82, .06, brass)
      for (let i = 0; i < 6; i++) {
        const dx = side * (.09 + i * .15)
        box(dx, 1, .33, .026, .03, .46, steel)
        box(dx, 1.04, .22 + i % 3 * .095, .096, .07, .08, i === 0 ? 0xc74739 : porcelain)
      }
    }
    box(0, 1.86, -1.9, 4.82, 1.93, .08, dark)
    box(0, 1.86, -1.83, 4.64, 1.75, .07, 0x395566)
    for (let i = -5; i <= 5; i++) {
      const h = .14 + .58 * Math.abs(Math.cos(i * 1.32))
      box(i * .32, 2, -1.77, .12, h, .04, 0x86faea, light)
    }
    box(0, 2.98, -1.83, .89, .19, .12, 0xff4429, light)
    return
  }
  if (kind === 'parlor') {
    box(0, .23, 0, width, .33, depth, 0x59352c)
    for (const side of [-1, 1]) {
      box(side * (width / 2 - .13), .49, 0, .26, .65, depth, color)
      box(side * .67, .49, .08, 1.32, .22, .84, color)
      box(side * .67, .72, -.38, 1.32, .72, .27, color)
      box(side * 1.03, .77, -.12, .45, .42, .19, side > 0 ? 0xb79860 : 0x69807c)
    }
    if (z < 0) {
      box(1.28, .022, 3.3, 5.8, .026, 3.2, 0x8a4935)
      box(1.28, .039, 3.3, 5.48, .012, 2.86, brass)
      box(1.28, .047, 3.3, 5.31, .011, 2.69, 0x744438)
      for (const offset of [-1, 0, 1]) {
        box(offset, 1.98, -.64, .84, 1.04, .08, dark)
        box(offset, 1.98, -.59, .73, .94, .038, porcelain)
        box(offset, 1.98, -.56, .59, .78, .028, 0x49707c)
        box(offset, 1.79, -.535, .59, .4, .022, 0x314536)
        box(offset + .1, 2.15, -.532, .14, .14, .016, brass)
      }
    }
    return
  }
  if (kind === 'reception') {
    box(0, height / 2, 0, width, height, depth, color)
    box(0, height, 0, width + .08, .08, depth + .09, 0x422a20)
    box(0, .1, front, width, .15, .08, dark)
    for (let i = 0; i < 6; i++) {
      const u = (i - 2.5) * width / 6
      box(u, .6, front + .01, .93, .74, .04, 0x543829)
      box(u, .6, front + .04, .87, .66, .03, color)
    }
    // Guest register, brass bell and a shaded lamp.
    box(-1.68, height + .065, .16, .85, .06, .52, 0x314746)
    for (const side of [-1, 1]) box(-1.68 + side * .194, height + .109, .16, .37, .038, .49, porcelain)
    box(-.81, height + .07, .28, .26, .06, .24, dark)
    box(-.81, height + .14, .28, .18, .1, .18, brass)
    box(-.81, height + .21, .28, .05, .05, .05, brass)
    box(-2.63, height + .08, 0, .35, .08, .34, brass)
    box(-2.63, height + .33, 0, .05, .53, .045, brass)
    box(-2.63, height + .59, 0, .53, .31, .43, 0xffc36e, light)
    box(-2.63, height + .77, 0, .53, .04, .43, dark)
  }
  if (kind === 'shower') {
    box(0, .07, 0, width, .14, depth, porcelain)
    box(0, 1.22, -front + .025, width, 2.42, .05, 0x6c827f)
    for (const y of [.22, 1.2, 2.34]) box(0, y, -front + .06, width, .058, .03, porcelain)
    box(width / 2 - .03, 1.16, 0, .06, 2.32, depth, 0x617a79)
    box(0, 2.28, front - .1, width, .036, .036, steel)
    for (let i = 0; i < 10; i++) {
      const u = -.65 + i * .103
      const fold = front - (i % 2 ? .073 : .115)
      box(u, 2.24, fold, .024, .09, .026, brass)
      box(u, 1.2, fold, .11, 2, .054, i % 2 ? 0x728886 : 0x9eb3ad)
      for (const y of [.35, .44, 1.91]) box(u, y, fold + .03, .11, .043, .014, 0x364d50)
    }
    box(.48, 2.04, -.59, .045, .05, .38, steel)
    box(.48, 1.53, -.71, .037, 1.06, .042, steel)
    box(.48, 1.99, -.43, .23, .06, .19, steel)
    box(.48, 1, -.69, .12, .08, .13, brass)
  }
  if (kind === 'toilet') {
    box(-.31, .52, 0, .225, .82, .58, porcelain)
    box(-.31, .95, 0, .25, .05, .6, porcelain)
    box(-.27, .99, 0, .045, .035, .09, steel)
    box(.08, .19, 0, .36, .38, .32, porcelain)
    box(.09, .36, 0, .62, .19, .45, porcelain)
    box(.09, .48, 0, .63, .06, .48, 0x967c64)
    box(.09, .52, 0, .64, .045, .49, porcelain)
    box(-.38, 1.52, 0, .07, .04, .82, brass)
    box(-.325, 1.24, 0, .07, .61, .51, 0x9c4f39)
    box(-.28, 1.02, 0, .024, .055, .52, porcelain)
  }
  if (kind === 'partition') {
    box(0, height / 2, 0, width, height, depth, color)
    for (const y of [.1, 1.24, height - .06]) box(0, y, 0, width + .04, .1, depth, 0x3b4e48)
    box(0, height / 2, front, width + .045, height, .08, 0x483529)
    box(0, 1.61, front + .055, .18, .36, .04, brass)
    // Grouted floor. The walking surface stays at the same elevation.
    box(-1.83, .005, 0, 3.45, .008, depth, 0x394a47)
    for (let col = 0; col < 6; col++) for (let row = 0; row < 7; row++) {
      box(-.39 - col * .575, .013, (row - 3) * depth / 7, .56, .012, depth / 7 - .015,
        (col + row) % 2 ? 0xa6aaa0 : 0x778785)
    }
  }
  if (kind !== 'vanity' && kind !== 'kitchen') return
  const kitchen = kind === 'kitchen'
  const sink = kitchen ? -.6 : 0
  const back = -front + .03
  box(0, .07, 0, width - .12, .14, depth - .09, dark)
  box(0, height / 2, 0, width, height - .14, depth - .04, color)
  const doorWidth = kitchen ? width / 4 : width / 2
  for (let i = 0; i < (kitchen ? 3 : 2); i++) {
    const u = -width / 2 + doorWidth * (i + .5)
    box(u, .465, front, doorWidth - .038, .64, .05, color)
    box(u, .465, front + .027, doorWidth - .16, .49, .014, 0x354441)
    box(u, .465, front + .037, doorWidth - .19, .46, .015, color)
    box(u, .69, front + .067, .24, .03, .055, brass)
  }
  box(0, height - .04, 0, width, .09, depth + .04, porcelain)
  box(sink, height + .02, .04, .86, .04, .54, steel)
  box(sink, height + .041, .04, .78, .014, .47, 0x36484d)
  box(sink, height + .05, .04, .085, .01, .085, steel)
  box(sink, height + .21, -.29, .055, .42, .055, steel)
  box(sink, height + .405, -.13, .055, .05, .35, steel)
  box(sink, height + .36, .025, .065, .095, .065, steel)
  box(sink, height + .18, .025, .026, .27, .026, 0xa7e6ff, running)
  box(sink, height + .058, .04, .74, .018, .44, 0x458bfc, running)
  for (const side of [-1, 1]) {
    box(sink + side * .16, height + .05, -.29, .065, .09, .065, steel)
    box(sink + side * .16, height + .1, -.29, .114, .03, .07, side > 0 ? 0x6498ad : 0xad5141)
  }
  if (kitchen) {
    box(0, 1.29, back, width, .78, .04, 0x887960)
    for (let i = 0; i < 10; i++) for (let row = 0; row < 3; row++) {
      box((i - 4.5) * width / 10, 1.04 + row * .255, back + .03, width / 10 - .01, .244, .03,
        row === 1 ? 0x778479 : 0xcbb994)
    }
    for (const y of [1.7, 2.18]) {
      box(-.52, y, back + .17, 2.04, .065, .36, 0x5e402d)
      for (const dx of [-1.37, .31]) box(dx, y - .1, back + .083, .05, .18, .14, dark)
    }
    for (const [i, tint] of [0xa06a38, 0xdcc599, 0x6d8260, 0xb2553b].entries()) {
      const u = -1.27 + i * .29
      box(u, 1.87, -.24, .204, .27, .19, tint)
      box(u, 2.02, -.24, .21, .042, .203, dark)
      box(u, 1.87, -.14, .14, .085, .012, porcelain)
      box(u, 2.31, -.22, .155, .19, .15, porcelain)
      box(u + .095, 2.31, -.22, .07, .094, .052, porcelain)
    }
    const oven = (width - doorWidth) / 2
    box(oven, .46, front, .78, .74, .08, dark)
    box(oven, .39, front + .045, .66, .44, .022, 0x515653)
    box(oven, .61, front + .09, .68, .046, .066, steel)
    box(oven, .91, 0, .8, .045, .76, dark)
    for (const i of [-1, 1]) {
      for (const j of [-1, 1]) {
        box(oven + i * .19, .945, j * .18, .264, .03, .235, 0x505052)
        box(oven + i * .19, .962, j * .18, .18, .019, .15, dark)
      }
      box(oven + i * .23, .76, front + .06, .066, .066, .068, brass)
    }
    box(oven, 2.24, back + .16, .42, .94, .31, 0x464945)
    box(oven, 1.78, -.1, .96, .17, .72, dark)
    box(oven, 1.68, .14, .65, .04, .11, 0xffcd85, light)
    box(oven - .18, 1.073, .18, .34, .21, .31, 0x944530)
    box(oven - .18, 1.196, .18, .36, .042, .32, dark)
    box(oven - .18, 1.24, .18, .087, .05, .07, brass)
  } else {
    box(0, 1.81, back, 1.35, 1.28, .082, brass)
    box(0, 1.81, back + .06, 1.25, 1.18, .062, 0x70848a)
    box(0, 2.53, back + .091, 1.17, .094, .13, 0xf6e9d4, light)
    box(.57, .99, .12, .14, .21, .15, 0x698476)
    box(.56, 1.13, .12, .084, .08, .075, porcelain)
    // The room number becomes legible in the steam.
    box(0, 1.81, back + .104, 1.24, 1.16, .018, 0x91b5ff, running)
    const mark = (dx: number, y: number, w: number, h: number) =>
      box(dx - .16, y + .22, back + .125, w, h, .016, 0x63332e, running)
    mark(-.21, 1.81, .058, .55)
    mark(-.26, 2.06, .118, .052)
    for (const y of [1.56, 1.81, 2.06]) mark(.15, y, .28, .052)
    mark(.265, 1.94, .05, .25)
    mark(.035, 1.68, .05, .25)
  }
  return { point: { x: x + sink, z: z + front + .07 }, kitchen }
}

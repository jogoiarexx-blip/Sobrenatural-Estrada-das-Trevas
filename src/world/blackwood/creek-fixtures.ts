import type { LandmarkId } from './layout'
import type { Piece } from './room-fixtures'

// Furniture is collidable in the room JSON. Accents stay on its footprint
// or against a wall. All fixtures share the two existing room batches.
export function furnishCreek(room: LandmarkId, solids: Piece[], lights: Piece[]) {
  const wood = 0x945635, dark = 0x442824, brass = 0xe1ab55, ivory = 0xffe7bd
  const add = (x: number, y: number, z: number, w: number, h: number, d: number, tint: number, batch = solids) =>
    batch.push({ x, y, z, w, h, d, tint })
  function book(x: number, y: number, z: number, entries = 4) {
    add(x, y + .021, z, .69, .04, .42, 0x862f23)
    for (const side of [-1, 1]) {
      add(x + side * .16, y + .058, z, .302, .04, .39, ivory, lights)
      for (let i = 0; i < entries; i++) {
        add(x + side * .16, y + .084, z - .11 + i * (.24 / entries), i === entries - 1 ? .12 : .21, .006, .013, wood)
      }
    }
    add(x + .24, y + .09, z + .08, .04, .01, .29, 0xab302a)
  }
  function lamp(x: number, y: number, z: number) {
    add(x, y + .045, z, .27, .09, .27, dark)
    add(x, y + .245, z, .165, .32, .165, 0xffc069, lights)
    add(x, y + .445, z, .28, .09, .28, brass)
    add(x, y + .52, z, .11, .08, .11, dark)
    for (const s of [-1, 1]) add(x + s * .094, y + .245, z, .028, .34, .195, dark)
  }
  if (room === 'fazenda') {
    add(3.1, .861, 2.4, 2.38, .02, .88, 0x9d3f33)
    for (const z of [2.03, 2.77]) add(3.1, .88, z, 2.38, .015, .04, ivory)
    book(2.36, .872, 2.4)
    lamp(3.94, .872, 2.33)
    for (const x of [2.97, 3.31]) {
      add(x, .908, 2.33, .28, .072, .46, 0x246460)
      add(x, .967, 2.29, .25, .047, .39, ivory)
    }
    for (const x of [-2.86, 2.86]) {
      add(x, 1.9, -5.36, 1.87, 1.59, .12, dark)
      for (const dx of [-.42, .42]) for (const y of [1.55, 2.24])
        add(x + dx, y, -5.28, .765, .605, .05, 0x76acbf, lights)
      add(x, 1.055, -5.32, 2.14, .15, .32, wood)
    }
  }
  if (room === 'bar') {
    book(.16, 1.11, -3.4)
    add(0, 1.065, -3.75, 9, .088, 1.25, wood)
    add(0, .982, -3.12, 8.98, .037, .045, brass)
    add(0, .165, -3.12, 8.98, .066, .045, brass)
    for (let k = -3; k <= 3; k++) {
      add(1.25 * k, .57, -3.113, 1.14, .69, .021, wood)
      add(1.25 * k, .57, -3.098, 1, .56, .019, 0x5f3426)
    }
    for (const side of [-1, 1]) {
      lamp(side * 2.51, 1.11, -3.55)
      const x = side * 2.93
      add(x, 1.92, -4.87, 2.86, 1.77, .06, dark)
      for (const offset of [-1.38, 1.38]) add(x + offset, 1.92, -4.75, .106, 1.8, .28, wood)
      for (let row = 0; row < 3; row++) {
        const y = 1.22 + .52 * row
        add(x, y, -4.73, 2.74, .065, .315, wood)
        add(x, y - .047, -4.57, 2.64, .025, .02, 0xffab51, lights)
        for (let i = -4; i <= 4; i++) {
          if ((i + row + side) % 4 === 0) continue
          const bx = x + i * .264
          const h = i % 2 ? .206 : .251
          const glass = [0x478072, 0xa04a30, 0xd09040][(i + row + 4) % 3]!
          add(bx, y + .034 + h / 2, -4.72, .14, h, .14, glass)
          add(bx, y + .081 + h, -4.72, .069, .11, .069, glass)
          add(bx, y + .139, -4.643, .125, .088, .02, ivory)
        }
      }
    }
    add(0, 2.11, -4.85, 2.65, 1.38, .081, wood)
    add(0, 2.11, -4.792, 2.49, 1.23, .06, 0x183734)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        add(side * .49, 2.43 - i * .166, -4.75, i % 2 ? .65 : .76, .026, .014, 0xb8c29c)
        add(side * 1.01, 2.43 - i * .166, -4.75, .133, .026, .014, brass)
      }
    }
    for (const z of [0, 2.8]) lamp(3.7, .8, z)
  }
  if (room === 'igreja') {
    add(3.45, 1.06, -6.35, 1.39, .095, .75, wood)
    add(3.45, 1.12, -6.3, 1.06, .055, .6, brass, lights)
    book(3.45, 1.15, -6.3, 3)
    add(3.45, 1.68, -6.78, .25, .25, .07, brass, lights)
    add(0, .009, .4, 2.66, .018, 10.9, 0x782e32)
    for (const side of [-1, 1]) {
      add(side * 1.19, .024, .4, .056, .012, 10.9, brass)
      for (const z of [-3, -1, 1, 3]) {
        add(2.9 * side, .947, z, 2.23, .096, .65, 0x703438)
        add(2.9 * side, 1.113, z + .335, 2.3, .466, .12, dark)
        add(2.9 * side, 1.375, z + .335, 2.3, .074, .13, wood)
      }
      for (let i = 0; i < 3; i++) {
        const x = side * (1.38 + i * .29)
        const h = .32 + i * .14
        add(x, 1.04, -5.71, .188, .08, .188, brass)
        add(x, 1.08 + h / 2, -5.71, .097, h, .097, ivory)
        add(x, 1.15 + h, -5.71, .054, .127, .054, 0xffcb72, lights)
      }
    }
    for (let i = -4; i <= 4; i++) {
      const x = i * .567, rows = 8 - Math.abs(i)
      add(x, 1.02 + rows * .176, -6.86, .57, rows * .352 + .14, .088, dark)
      for (let k = 0; k < rows; k++) {
        const gold = !i || k === 4 && Math.abs(i) < 3
        const tint = gold ? 0xffdb81 : [0x3e78a8, 0x4dabb1, 0x863858][(Math.abs(i) + k) % 3]!
        add(x, 1.19 + k * .352, -6.797, .502, .305, .05, tint, lights)
      }
    }
    add(0, 1.065, -5.62, 2.32, .13, .55, dark)
    for (let i = -1; i <= 1; i++) {
      const width = .46 - .09 * i, x = i * .73
      add(x, 1.17, -5.62, width + .094, .083, width + .094, brass, lights)
      add(x, 1.36, -5.62, width, .3, width, brass)
      add(x, 1.56, -5.62, width * .68, .119, width * .68, brass)
      add(x, 1.665, -5.62, .077, .12, .077, dark)
    }
  }
}

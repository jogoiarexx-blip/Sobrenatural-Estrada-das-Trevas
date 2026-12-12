// Original seamless procedural tiles. Rebuild with Node and ImageMagick.
import { execFileSync } from 'node:child_process'
import { writeFileSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const width = 512, height = 256
const data = Buffer.alloc(width * height)
const wave = t => Math.sin(Math.PI * 2 * t)
function hash(x, y) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263)
  n = Math.imul(n ^ n >>> 13, 1274126177)
  return ((n ^ n >>> 16) >>> 0) / 4294967296 - .5
}
for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
  // 112 useful pixels with eight wrapped pixels of padding on each edge.
  const u = (x % 128 + 104) % 112, v = (y % 128 + 104) % 112
  const tile = (x >> 7) + 4 * (y >> 7)
  const grit = hash(u,v)
  const grain = wave(v / 7 + .3 * wave(u / 112) + .17 * wave((u + v) / 28))
  const block = Math.floor(v / 14)
  const stagger = (u + (block % 2) * 14) % 112
  const seam = v % 14
  const bark = wave(u / 8 + .25 * wave(v / 56) + .3 * wave((v + u) / 28))
  const leaf = (v + Math.abs(u % 16 - 8)) % 14
  const values = [
    // Brick, timber, canvas, automotive paint, bark, foliage, roof, plaster.
    seam < 2 || stagger % 28 < 2 ? 159 + 19 * grit :
      222 + 29 * hash(Math.floor(stagger / 28), block) + grit * 32 + (seam === 2 ? 15 : 0),
    seam === 0 ? 130 : 216 + 17 * grain + 23 * grit + hash(block,7) * 24 + (seam === 1 ? 20 : 0),
    220 + 15 * wave((u + v) / 4) + 9 * wave((v - u) / 4) + grit * 27,
    222 + 14 * wave(v / 112) + 7 * wave(v / 28) + 12 * grit + 8 * hash(v, 3),
    207 + 26 * bark + 11 * wave(u / 4 + bark) + 36 * grit,
    181 + leaf * 4 + 24 * wave((u + v) / 8) + 35 * grit,
    193 + seam * 3 + grit * 22 - (seam < 2 || stagger % 14 === 0 ? 52 : 0),
    221 + 35 * grit + 12 * wave(u / 28 + wave(v / 56)) + 14 * hash(u >> 2, v >> 2),
  ]
  data[y * width + x] = Math.min(255, Math.round(values[tile]))
}
const file = 'assets/shared/materials.webp'
const bytes = execFileSync('convert', ['-size', '512x256', '-depth', '8', 'gray:-', '-quality', '82', 'webp:-'], { input: data })
writeFileSync('public/' + file, bytes)
const path = 'public/assets/catalog.json'
const catalog = JSON.parse(readFileSync(path))
const extras = catalog.assets.filter(asset => asset.id !== 'ground-grain' && asset.id !== 'materials')
catalog.assets = [catalog.assets[0], {
  ...catalog.assets[0], id: 'materials', path: file,
  sha256: createHash('sha256').update(bytes).digest('hex'),
  origin: 'Atlas procedural original gerado por scripts/materials.mjs',
  bytes: bytes.length, resolution: [512,256], status: 'runtime',
}, ...extras]
writeFileSync(path, JSON.stringify(catalog, null, 2) + '\n')

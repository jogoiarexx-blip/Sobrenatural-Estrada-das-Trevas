import { BufferAttribute, BufferGeometry, Color, Mesh, MeshLambertMaterial } from 'three'
import type { BoxGeometry, Texture } from 'three'
import { roomTextureScale, surface } from '../surface-atlas'
import type { Piece } from './room-fixtures'

// Build the immutable shell once on entry. Keep moving parts and switched
// lights instanced separately. No other interior holds this buffer.
export function fixtureMesh(box: BoxGeometry, parts: readonly Piece[], atlas?: Texture) {
  const position = box.getAttribute('position')
  const normal = box.getAttribute('normal')
  const uv = box.getAttribute('uv')
  const index = box.getIndex()!
  const count = parts.length * position.count
  const xyz = new Float32Array(count * 3)
  const normals = new Int8Array(count * 3)
  const colors = new Float32Array(count * 3)
  const coords = new Float32Array(count * 2)
  const tiles = new Uint8Array(count)
  const IndexArray = count > 65535 ? Uint32Array : Uint16Array
  const indices = new IndexArray(parts.length * index.count)
  const color = new Color()
  for (let k = 0; k < parts.length; k++) {
    const { x, y, z, w, h, d, tint } = parts[k]!
    const start = k * position.count
    color.setHex(tint)
    // UV density and plaster assignment match the shared instancing shader.
    const u = Math.max(.05, w / roomTextureScale)
    const v = Math.max(.05, h / roomTextureScale)
    const depth = Math.max(.05, d / roomTextureScale)
    for (let i = 0; i < position.count; i++) {
      const j = start + i
      const nx = normal.getX(i), ny = normal.getY(i)
      xyz[j * 3] = x + position.getX(i) * w
      xyz[j * 3 + 1] = y + position.getY(i) * h
      xyz[j * 3 + 2] = z + position.getZ(i) * d
      normals[j * 3] = nx * 127
      normals[j * 3 + 1] = ny * 127
      normals[j * 3 + 2] = normal.getZ(i) * 127
      color.toArray(colors, j * 3)
      coords[j * 2] = uv.getX(i) * (nx ? depth : u)
      coords[j * 2 + 1] = uv.getY(i) * (ny ? depth : v)
      tiles[j] = h > 2.3 ? 1 : 0
    }
    for (let i = 0; i < index.count; i++) indices[k * index.count + i] = start + index.getX(i)
  }
  const geometry = new BufferGeometry()
  geometry.setIndex(new BufferAttribute(indices, 1))
  geometry.setAttribute('position', new BufferAttribute(xyz, 3))
  geometry.setAttribute('normal', new BufferAttribute(normals, 3, true))
  geometry.setAttribute('uv', new BufferAttribute(coords, 2))
  geometry.setAttribute('color', new BufferAttribute(colors, 3))
  geometry.setAttribute('plaster', new BufferAttribute(tiles, 1))
  geometry.computeBoundingSphere()
  const material = surface(new MeshLambertMaterial({ vertexColors: true }), atlas, 'wood')
  material.defines = { ...material.defines, PACKED_INTERIOR: 1 }
  return new Mesh(geometry, material)
}

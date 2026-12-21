import { BufferAttribute, BufferGeometry, Color, Float16BufferAttribute, Mesh, MeshLambertMaterial } from 'three'
import type { BoxGeometry, Texture } from 'three'
import { roomTextureScale, surface } from '../surface-atlas'
import type { Piece } from './room-fixtures'

// Shader layout shared by packed room shells.
export function packedInteriorMaterial(atlas?: Texture) {
  const material = surface(new MeshLambertMaterial({ vertexColors: true }), atlas, 'wood')
  material.defines = { ...material.defines, PACKED_INTERIOR: 1 }
  return material
}

// Build the immutable shell once on entry. No other interior holds this buffer.
export function fixtureMesh(box: BoxGeometry, parts: readonly Piece[], atlas?: Texture, centreZ?: number, shared?: MeshLambertMaterial) {
  const position = box.getAttribute('position')
  const normal = box.getAttribute('normal')
  const uv = box.getAttribute('uv')
  const index = box.getIndex()!
  const count = parts.length * position.count
  const compact = centreZ !== undefined
  const xyz = compact ? new Int16Array(count * 3) : new Float32Array(count * 3)
  function mm(value: number) {
    const units = Math.round(value * 1000)
    if (Math.abs(units) > 32767) throw new RangeError('Peça fora dos limites da galeria')
    return units
  }
  const normals = new Int8Array(count * 3)
  const colors = new BufferAttribute(compact ? new Uint16Array(count * 3) : new Float32Array(count * 3), 3, compact)
  const coords = compact ? new Float16BufferAttribute(count * 2, 2) : new BufferAttribute(new Float32Array(count * 2), 2)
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
      const px = x + position.getX(i) * w
      const py = y + position.getY(i) * h
      const pz = z + position.getZ(i) * d
      xyz[j * 3] = compact ? mm(px) : px
      xyz[j * 3 + 1] = compact ? mm(py) : py
      xyz[j * 3 + 2] = compact ? mm(pz - centreZ) : pz
      normals[j * 3] = nx * 127
      normals[j * 3 + 1] = ny * 127
      normals[j * 3 + 2] = normal.getZ(i) * 127
      colors.setXYZ(j, color.r, color.g, color.b)
      coords.setXY(j, uv.getX(i) * (nx ? depth : u), uv.getY(i) * (ny ? depth : v))
      tiles[j] = h > 2.3 ? 1 : 0
    }
    for (let i = 0; i < index.count; i++) indices[k * index.count + i] = start + index.getX(i)
  }
  const geometry = new BufferGeometry()
  geometry.setIndex(new BufferAttribute(indices, 1))
  geometry.setAttribute('position', new BufferAttribute(xyz, 3))
  geometry.setAttribute('normal', new BufferAttribute(normals, 3, true))
  geometry.setAttribute('uv', coords)
  geometry.setAttribute('color', colors)
  geometry.setAttribute('plaster', new BufferAttribute(tiles, 1))
  geometry.computeBoundingSphere()
  const material = shared ?? packedInteriorMaterial(atlas)
  const mesh = new Mesh(geometry, material)
  if (compact) {
    mesh.position.z = centreZ
    mesh.scale.setScalar(.001)
  }
  return mesh
}

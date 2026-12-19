import { readFile, writeFile } from 'node:fs/promises'
import { MeshoptEncoder } from 'meshoptimizer'
import assert from 'node:assert/strict'

// Specific to the single primitive exported from the original FBX. Reorder
// triangles and vertex records, leaving the skeleton and clip bytes untouched.
const data=await readFile(process.argv[2])
const length=data.readUInt32LE(12),bin=28+length
const gltf=JSON.parse(data.subarray(20,20+length))
const primitive=gltf.meshes[0].primitives[0]
function buffer(id){
  const a=gltf.accessors[id],v=gltf.bufferViews[a.bufferView]
  assert(!a.byteOffset&&!v.byteStride&&!a.sparse&&v.buffer===0)
  return data.subarray(bin+v.byteOffset,bin+v.byteOffset+v.byteLength)
}
const original=buffer(primitive.indices)
const indices=new Uint16Array(original.buffer,original.byteOffset,original.length/2)
assert.equal(indices.length,30000)
await MeshoptEncoder.ready
const sorted=Uint32Array.from(indices)
const [map,count]=MeshoptEncoder.reorderMesh(sorted,true,false)
assert.equal(count,7521)
const triangles=idx=>Array.from({length:idx.length/3},(_,i)=>idx.slice(i*3,i*3+3).join(',')).sort()
assert.deepEqual(triangles(indices.map(i=>map[i])),triangles(sorted))
for(const id of Object.values(primitive.attributes)){
  const attr=buffer(id),source=Buffer.from(attr),stride=attr.length/count
  assert.equal(gltf.accessors[id].count,count)
  assert(Number.isInteger(stride))
  for(let i=0;i<count;i++) source.copy(attr,map[i]*stride,i*stride,(i+1)*stride)
  for(let i=0;i<count;i++) assert(source.subarray(i*stride,(i+1)*stride).equals(attr.subarray(map[i]*stride,(map[i]+1)*stride)))
}
indices.set(sorted)
await writeFile(process.argv[3],data)

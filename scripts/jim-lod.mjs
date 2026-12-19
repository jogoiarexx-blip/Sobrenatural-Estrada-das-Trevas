// Offline only. Reuse the GLB's vertex, UV and skin buffers at both distances.
import { readFile,writeFile } from 'node:fs/promises'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js'

const base = new URL('../public/assets/jim/',import.meta.url)
const bytes=await readFile(new URL('jim.glb',base))
const model=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')
const geometry=model.scene.getObjectByName('char1').geometry
await MeshoptSimplifier.ready
const [indices,error]=MeshoptSimplifier.simplify(geometry.index.array,geometry.attributes.position.array,3,12000,.008,['LockBorder'])
await writeFile(new URL('far.bin',base),new Uint16Array(indices))
console.log({triangles:indices.length/3,error})

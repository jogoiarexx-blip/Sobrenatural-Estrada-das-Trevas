import { Box3, DynamicDrawUsage, Matrix4 } from 'three'
import type { InstancedMesh,Frustum } from 'three'

// A sector's immutable instances are always in world axes relative to its row.
// Preserve source order and colours. Only the changed suffix is sent to the GPU.
export function instanceFilter(mesh:InstancedMesh,centerZ:number){
  if(!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
  const template=mesh.geometry.boundingBox!
  const matrix=new Matrix4()
  const bounds=Array.from({length:mesh.count},(_,i)=>{
    mesh.getMatrixAt(i,matrix)
    matrix.elements[14]+=centerZ
    return new Box3().copy(template).applyMatrix4(matrix).expandByScalar(.025)
  })
  const matrices=mesh.instanceMatrix.array.slice()
  const colors=mesh.instanceColor?.array.slice()
  const lookup=Int32Array.from(bounds,(_,i)=>i)
  mesh.instanceMatrix.setUsage(DynamicDrawUsage)
  mesh.instanceColor?.setUsage(DynamicDrawUsage)
  return (frustum?:Frustum)=>{
    let count=0,first=lookup.length
    for(let i=0;i<bounds.length;i++){
      if(frustum && !frustum.intersectsBox(bounds[i]!)) continue
      if(lookup[count]!==i){
        first=Math.min(first,count)
        lookup[count]=i
        for(let n=0;n<16;n++) mesh.instanceMatrix.array[count*16+n]=matrices[i*16+n]!
        if(colors) for(let n=0;n<3;n++) mesh.instanceColor!.array[count*3+n]=colors[i*3+n]!
      }
      count++
    }
    mesh.count=count
    if(first>=count) return
    // A batch may have been culled for several frames since the last GPU upload.
    for(const attribute of [mesh.instanceMatrix,mesh.instanceColor]){
      if(!attribute) continue
      const start=Math.min(first*attribute.itemSize,attribute.updateRanges[0]?.start??Infinity)
      const end=Math.max(count*attribute.itemSize,(attribute.updateRanges[0]?.count??0)+(attribute.updateRanges[0]?.start??0))
      attribute.clearUpdateRanges()
      attribute.addUpdateRange(start,end-start)
      attribute.needsUpdate=true
    }
  }
}

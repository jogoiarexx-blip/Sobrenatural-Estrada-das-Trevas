import { Box3, DynamicDrawUsage, Matrix4 } from 'three'
import type { InstancedMesh,Frustum } from 'three'

export type InstanceRange = {
  eye:{x:number;z:number}
  near:number
  far:number
  distant?:boolean
  sharedBounds?:Box3
}

// A sector's immutable instances are always in world axes relative to its row.
// Preserve source order and colours. Only the changed span is sent to the GPU.
export function instanceFilter(mesh:InstancedMesh,centerZ:number,range?:InstanceRange,hidden?:(bounds:Box3)=>boolean){
  if(!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
  const template=range?.sharedBounds ?? mesh.geometry.boundingBox!
  const matrix=new Matrix4()
  const bounds=Array.from({length:mesh.count},(_,i)=>{
    mesh.getMatrixAt(i,matrix)
    matrix.elements[14]+=centerZ
    return new Box3().copy(template).applyMatrix4(matrix).expandByScalar(.025)
  })
  // Contiguous runs preserve the original draw order. A rejected box
  // encloses every padded instance, including overhangs at sector seams.
  const stride = 16
  const groups: Box3[] = []
  const whole = new Box3()
  for (let i=0;i<bounds.length;i++) {
    if (i % stride === 0) groups.push(new Box3())
    groups[groups.length-1]!.union(bounds[i]!)
    whole.union(bounds[i]!)
  }
  const reduced=new Uint8Array(range ? mesh.count : 0)
  const matrices=mesh.instanceMatrix.array.slice()
  const colors=mesh.instanceColor?.array.slice()
  const lookup=Int32Array.from(bounds,(_,i)=>i)
  mesh.instanceMatrix.setUsage(DynamicDrawUsage)
  mesh.instanceColor?.setUsage(DynamicDrawUsage)
  const lastPlanes = new Float64Array(24)
  let previous = false, hadFrustum = false, eyeX=NaN, eyeZ=NaN
  return (frustum?:Frustum)=>{
    let same=previous && hadFrustum===!!frustum && (!range || eyeX===range.eye.x && eyeZ===range.eye.z)
    if (frustum) for(let i=0;i<6;i++) {
      const {normal,constant}=frustum.planes[i]!
      const offset=i*4
      if(lastPlanes[offset]!==normal.x || lastPlanes[offset+1]!==normal.y ||
         lastPlanes[offset+2]!==normal.z || lastPlanes[offset+3]!==constant) same=false
      lastPlanes[offset]=normal.x
      lastPlanes[offset+1]=normal.y
      lastPlanes[offset+2]=normal.z
      lastPlanes[offset+3]=constant
    }
    if(same) return
    previous=true
    hadFrustum=!!frustum
    if(range){eyeX=range.eye.x;eyeZ=range.eye.z}
    if (frustum && bounds.length >= 8 && !frustum.intersectsBox(whole)) {
      mesh.count = 0
      return
    }
    let count=0,first=lookup.length,last=-1
    for(let i=0;i<bounds.length;i++){
      if (frustum && groups.length > 1 && i % stride === 0 &&
          !frustum.intersectsBox(groups[i / stride]!)) {
        i += stride - 1
        continue
      }
      if(frustum && !frustum.intersectsBox(bounds[i]!)) continue
      if(frustum && hidden?.(bounds[i]!)) continue
      if(range){
        // Distance to the nearest point of the footprint, so long strips
        // and canopies that overlap the near zone remain fully visible.
        const box=bounds[i]!,{x,z}=range.eye
        const dx=Math.max(0,box.min.x-x,x-box.max.x)
        const dz=Math.max(0,box.min.z-z,z-box.max.z)
        const limit=reduced[i]?range.near:range.far
        const far=dx*dx+dz*dz>limit*limit
        reduced[i]=Number(far)
        if(far!==!!range.distant)continue
      }
      if(lookup[count]!==i){
        first=Math.min(first,count)
        last=count
        lookup[count]=i
        for(let n=0;n<16;n++) mesh.instanceMatrix.array[count*16+n]=matrices[i*16+n]!
        if(colors) for(let n=0;n<3;n++) mesh.instanceColor!.array[count*3+n]=colors[i*3+n]!
      }
      count++
    }
    mesh.count=count
    if(last<0) return
    // A batch may have been culled for several frames since the last GPU upload.
    for(const attribute of [mesh.instanceMatrix,mesh.instanceColor]){
      if(!attribute) continue
      const start=Math.min(first*attribute.itemSize,attribute.updateRanges[0]?.start??Infinity)
      const end=Math.max((last+1)*attribute.itemSize,(attribute.updateRanges[0]?.count??0)+(attribute.updateRanges[0]?.start??0))
      attribute.clearUpdateRanges()
      attribute.addUpdateRange(start,end-start)
      attribute.needsUpdate=true
    }
  }
}

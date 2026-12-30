import type { Box3, Frustum } from 'three'
import type { Rectangle } from '../world/training-ground'

type Eye = {x:number; y:number; z:number}
type Building = {bounds:Rectangle; height:number}

// One opaque face per sector, shared by all vegetation batches. The inset
// leaves window/roof edges visible. Never use a face clipped by the near plane.
export function wallOcclusion(buildings: readonly Building[], eye: Eye) {
  let axisX = false, sign = 1, depth = 0, lateral = 0, score = 0
  let left = 0, right = 0, bottom = 0, top = 0
  const inset = .08
  function update(frustum?: Frustum) {
    score = 0
    if (!frustum) return
    const plane = frustum.planes[5]!
    const n = plane.normal
    for (const {bounds:b,height:h} of buildings) {
      // Reject walls crossing the near plane, including when inside a building.
      const min = (n.x >= 0 ? b.minX : b.maxX)*n.x + (n.z >= 0 ? b.minZ : b.maxZ)*n.z +
        Math.min(0,n.y*h) + plane.constant
      if (min <= inset || h <= 2*inset) continue
      for (let i=0;i<2;i++) {
        const x = i===0
        const lo = x ? b.minX : b.minZ, hi = x ? b.maxX : b.maxZ
        const origin = x ? eye.x : eye.z
        const s = origin < lo ? 1 : -1
        const d = s > 0 ? lo-origin : origin-hi
        if (d <= inset) continue
        const a = x ? b.minZ : b.minX, c = x ? b.maxZ : b.maxX
        const side = x ? eye.z : eye.x
        const offset = (a+c)*.5-side
        const weight = (c-a)*h/(d*d+offset*offset)
        if (weight <= score || c-a <= 2*inset) continue
        score=weight
        axisX=x; sign=s; depth=d; lateral=side
        left=(a+inset-side)/d; right=(c-inset-side)/d
        bottom=(inset-eye.y)/d; top=(h-inset-eye.y)/d
      }
    }
  }
  function hides(box: Box3) {
    if (!score) return false
    const lo = axisX ? box.min.x-eye.x : box.min.z-eye.z
    const hi = axisX ? box.max.x-eye.x : box.max.z-eye.z
    const near = sign > 0 ? lo : -hi, far = sign > 0 ? hi : -lo
    if (near <= depth + inset) return false
    // Intersect the visible cones at both depth extremes. Linear edges
    // guarantee that the full box, not just its centre, is hidden.
    return (axisX ? box.min.z : box.min.x)-lateral > left*(left>0 ? far : near) &&
      (axisX ? box.max.z : box.max.x)-lateral < right*(right>0 ? near : far) &&
      box.min.y-eye.y > bottom*(bottom>0 ? far : near) &&
      box.max.y-eye.y < top*(top>0 ? near : far)
  }
  return {update,hides}
}

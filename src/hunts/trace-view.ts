import { CanvasTexture, Sprite, SpriteMaterial, SRGBColorSpace } from 'three'
import type { Scene } from 'three'
import { traces } from './traces'
import type { Trace } from './traces'

// Line art in a 64-unit square. Shape, not just colour, identifies the trace.
const glyphs: Record<Trace, string> = {
  frost: 'M32 6V58 M24 12L32 20L40 12 M24 52L32 44L40 52 M10 19L54 45 M10 45L54 19 M11 28L21 26L18 15 M46 49L43 38L54 36 M11 36L21 38L18 49 M46 15L43 26L54 28',
  key: 'M30 31A12 12 0 1 1 32 29L54 51L49 56L43 50L39 54L34 49L38 45L26 33 M17 18L20 21',
  bite: 'M8 15Q32 24 56 15 M12 17Q11 35 22 50L26 20 M52 17Q53 35 42 50L38 20 M30 20V28H34V20',
  ledger: 'M11 10H53V54H11Z M11 22H53 M25 22V54 M11 33H53 M11 43H53 M19 6V14 M45 6V14',
  tracks: 'M20 34Q10 42 14 48Q18 52 24 49Q33 46 40 50Q55 51 46 40L39 32Q30 25 20 34Z M12 22L14 27 M25 11L26 18 M39 11L38 18 M52 22L50 27',
  badge: 'M26 18L22 6 M37 18L41 6 M11 18H53V50L42 54L35 49L29 54L11 52Z M20 33A5 5 0 1 1 30 33A5 5 0 1 1 20 33 M17 45Q25 36 33 45 M39 30H47 M39 38H44',
  seal: 'M28 8A24 24 0 0 0 23 54 M36 56A24 24 0 0 0 41 10 M37 5L25 31L38 30L26 58 M14 25L25 31 M38 30L50 39',
  voice: 'M6 30V35 M15 20V44 M24 9V55 M33 23V41 M42 14V50 M51 26V38 M58 31V33',
  bark: 'M8 47Q12 22 33 7L17 33Z M19 54Q26 23 47 9L30 36Z M33 56Q40 32 56 19L44 43Z',
  pulse: 'M6 33H18L25 12L33 53L40 24L45 33H58 M13 18Q32 0 51 18 M13 46Q32 64 51 46',
  radio: 'M13 21L46 6 M8 21H56V51H8Z M16 36A8 8 0 1 0 32 36A8 8 0 1 0 16 36 M40 30H49 M40 38H49',
  bag: 'M9 22H55V51H9Z M23 22V13H41V22 M18 22V51 M46 22V51 M26 34H38',
  note: 'M14 8H39L51 20V55H14Z M39 8V21H51 M22 28H42 M22 37H42 M22 46H32',
}

function icon(kind: Trace) {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 144
  const ctx = canvas.getContext('2d')!
  ctx.scale(2,2)
  ctx.fillStyle = '#101c21'
  ctx.strokeStyle = '#' + traces[kind].color.toString(16).padStart(6,'0')
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.arc(32,32,29,0,Math.PI*2)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = ctx.strokeStyle
  ctx.fill(new Path2D('M25 63H39L32 71Z'))
  ctx.translate(9,9)
  ctx.scale(.72,.72)
  ctx.lineWidth = 4
  ctx.lineJoin = ctx.lineCap = 'round'
  ctx.stroke(new Path2D(glyphs[kind]))
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  return new SpriteMaterial({map, depthWrite:false})
}

export function createTraceView(scene: Scene) {
  const cache = new Map<Trace,SpriteMaterial>()
  const markers: Sprite[] = []
  return {
    show(index:number, kind:Trace, x:number, y:number, z:number) {
      let material = cache.get(kind)
      if (!material) {
        material = icon(kind)
        cache.set(kind,material)
      }
      let marker = markers[index]
      if (!marker) {
        marker = new Sprite(material)
        markers[index] = marker
        scene.add(marker)
      }
      marker.material = material
      marker.scale.set(.76,.855,1)
      marker.position.set(x,y,z)
      marker.visible = true
    },
    hide(index:number) {
      const marker = markers[index]
      if (marker) marker.visible = false
    },
    dispose() {
      markers.forEach(marker => marker.removeFromParent())
      cache.forEach(material => { material.map?.dispose(); material.dispose() })
    },
  }
}

import type { Point } from '../world/training-ground'
import { allLandmarks } from '../world/region/places'
import { roadNodes, roads } from '../world/region/roads'
import type { Waypoint } from '../vehicles/training-route'

const viewSize = 128
const center = viewSize / 2
const pixelsPerMeter = .75
const directions = ['N', 'NO', 'O', 'SO', 'S', 'SE', 'L', 'NE'] as const

export function createNavigationHud() {
  const panel = document.querySelector<HTMLElement>('#navigation-hud')!
  const map = document.querySelector<HTMLElement>('#mini-map')!
  const roadLayer = document.querySelector<HTMLElement>('#mini-roads')!
  const routeLayer = document.querySelector<HTMLElement>('#mini-route')!
  const marker = document.querySelector<HTMLElement>('#mini-marker')!
  const pin = document.querySelector<HTMLElement>('#mini-player')!
  const heading = document.querySelector<HTMLElement>('#compass-heading')!
  const target = document.querySelector<HTMLElement>('#mini-target')!

  function line(parent: HTMLElement) {
    const el = document.createElement('i')
    el.setAttribute('aria-hidden', 'true')
    parent.append(el)
    return el
  }

  const places = document.querySelector<HTMLElement>('#mini-places')!
  const footprints = allLandmarks.map(({bounds}) => {
    const node = line(places)
    node.style.width = (bounds.maxX - bounds.minX) * pixelsPerMeter + 'px'
    node.style.height = (bounds.maxZ - bounds.minZ) * pixelsPerMeter + 'px'
    return { node, x: bounds.minX, z: bounds.minZ }
  })
  const roadLines = roads.map(road => {
    const node = line(roadLayer)
    if (road.dirt) node.className = 'dirt'
    if (road.ridge) node.className = 'ridge'
    return node
  })
  const routeLines = Array.from({ length: roads.length }, () => line(routeLayer))
  const project = (point: Point, centerPoint: Point) => ({
    x: center + (point.x - centerPoint.x) * pixelsPerMeter,
    z: center + (point.z - centerPoint.z) * pixelsPerMeter,
  })
  let previousX: number | undefined
  let previousZ: number | undefined
  let previousRoute: readonly Point[] | undefined
  let previousWaypoint: Waypoint | undefined

  function segment(node: HTMLElement, a: Point, b: Point, origin: Point) {
    const from = project(a, origin)
    const to = project(b, origin)
    if ((from.x < -1 && to.x < -1) || (from.x > viewSize && to.x > viewSize) ||
        (from.z < -1 && to.z < -1) || (from.z > viewSize && to.z > viewSize)) {
      node.hidden = true
      return
    }
    const dx = to.x - from.x
    const dy = to.z - from.z
    node.hidden = false
    node.style.width = `${Math.hypot(dx, dy)}px`
    node.style.transform = `translate(${from.x}px, ${from.z}px) rotate(${Math.atan2(dy, dx)}rad)`
  }

  return {
    update(position: Point, yaw: number, route: readonly Point[] | undefined, waypoint: Waypoint | undefined, inside: boolean) {
      panel.hidden = inside
      if (inside) return
      const angle = Math.round(((yaw % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI)) * 180 / Math.PI)
      const direction = directions[Math.round(angle / 45) % directions.length]!
      if (heading.textContent !== direction) heading.textContent = direction
      pin.style.transform = `translate(-50%, -50%) rotate(${-angle}deg)`
      const distance = waypoint && Math.round(Math.hypot(waypoint.x - position.x, waypoint.z - position.z))
      const label = waypoint ? `${waypoint.name} · ${distance}\u00a0m` : ''
      if (target.textContent !== label) {
        target.textContent = label
        map.setAttribute('aria-label', label ? `Posição do caçador. Próximo ponto: ${label}` : 'Posição do caçador no minimapa')
      }
      const x = Math.round(position.x * 2) / 2
      const z = Math.round(position.z * 2) / 2
      if (x === previousX && z === previousZ && route === previousRoute && waypoint === previousWaypoint) return
      previousX = x; previousZ = z; previousRoute = route; previousWaypoint = waypoint
      const origin = { x, z }
      for (const building of footprints) {
        const p = project(building,origin)
        building.node.hidden = p.x < -25 || p.x > viewSize || p.z < -25 || p.z > viewSize
        if (!building.node.hidden) building.node.style.transform = 'translate('+p.x+'px,'+p.z+'px)'
      }
      roads.forEach(({ from, to }, index) => segment(roadLines[index]!, roadNodes[from], roadNodes[to], origin))
      let prior = origin
      routeLines.forEach((node, index) => {
        const point = route?.[index] ?? (index === 0 ? waypoint : undefined)
        if (point) { segment(node, prior, point, origin); prior = point } else node.hidden = true
      })
      if (waypoint) {
        const point = project(waypoint, origin)
        const dx = point.x - center, dy = point.z - center
        // Clip along the bearing so diagonal markers stay on the circular map.
        const scale = (center - 8) / Math.max(center - 8, Math.hypot(dx, dy))
        marker.style.left = `${center + dx * scale}px`
        marker.style.top = `${center + dy * scale}px`
      }
      marker.hidden = !waypoint
    },
    dispose() { panel.hidden = true; places.replaceChildren(); roadLayer.replaceChildren(); routeLayer.replaceChildren() },
  }
}

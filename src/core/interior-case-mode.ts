import { InstancedMesh, Object3D, Color } from 'three'
import type { Scene } from 'three'
import { caseIds, cases, evidenceFor, inReach } from '../missions/interior-cases'
import type { Evidence, Reading } from '../missions/interior-cases'
import { goods, bagLimit } from '../economy/market'
import { interiorOffsetX } from '../world/blackwood/interior-view'
import type { SceneResources } from '../world/scene-resources'
import type { Point } from '../world/training-ground'
import type { createCampaignMode } from './campaign-mode'

const ids = ['bulletin', ...caseIds] as const
export function createInteriorCaseMode(scene: Scene, assets: SceneResources, campaign: ReturnType<typeof createCampaignMode>,
  signal: AbortSignal, world: {
    duo(): boolean
    room(): string | undefined
    position(): Point
    usable(): boolean
    report(id: Reading['id'], note: string): void
  }) {
  const action = document.querySelector<HTMLButtonElement>('#case-action')!
  // Shared box and unlit road paint. Only rebuild when the room or its evidence changes.
  const documents = new InstancedMesh(assets.box, assets.stripe, ids.length * 5)
  const transform = new Object3D()
  const tint = new Color()
  documents.visible = false
  scene.add(documents)
  let previous = ''
  let busy = false
  function folder(item: Evidence) {
    function piece(x: number, y: number, z: number, w: number, d: number, color: number) {
      transform.position.set(interiorOffsetX + item.x + x, item.y + y, item.z + z)
      transform.scale.set(w, .014, d)
      transform.updateMatrix()
      documents.setMatrixAt(documents.count, transform.matrix)
      documents.setColorAt(documents.count++, tint.setHex(color))
    }
    piece(0, 0, 0, .46, .33, 0xffb644)
    piece(.022, .014, .006, .35, .29, 0xffffff)
    piece(-.12, .028, 0, .045, .3, 0xbb4321)
    for (const z of [-.06, .01]) piece(.056, .028, z, .21, .014, 0x463220)
  }
  function nearby(room: string) {
    const position = world.position()
    for (const id of ids) {
      const item = evidenceFor(campaign.state, id)
      if (item && inReach(item, room, position)) return { item, id }
    }
  }
  action.addEventListener('click', async () => {
    const room = world.room()
    if (!room || busy || !world.usable() || !campaign.ready) return
    const found = nearby(room)
    if (!found) return
    const { id, item } = found
    if (id === 'bulletin' && !world.duo()) {
      world.report(id,'Jim e Sam precisam comparar o boletim. Volte para fora e escolha Dupla em Equipe.')
      return
    }
    const stage = id === 'bulletin' ? 0 : campaign.state.cases?.[id] ?? 0
    const final = id !== 'bulletin' && stage + 1 === cases[id].steps.length
    if (id !== 'bulletin' && final && campaign.state.economy.bag[cases[id].reward] >= bagLimit) {
      world.report(id, 'Mochila cheia. Libere espaço para receber a recompensa e volte à pista.')
      return
    }
    busy = true
    action.disabled = true
    const result = await campaign.execute({ type: 'read', id, stage, room, position: { ...world.position() } })
    busy = false
    if (signal.aborted) return
    const reward = final ? ' · Recebeu 1 × ' + goods[cases[id].reward].name : ''
    world.report(id, result === 'applied' ? item.note + reward : 'Não foi possível registrar esta pista. Verifique o caso e tente novamente.')
  }, { signal })
  signal.addEventListener('abort', () => {
    action.hidden = true
    documents.removeFromParent()
    documents.dispose()
  }, { once: true })
  return function update() {
    const room = world.room()
    if (!room || !campaign.ready) {
      previous = ''
      documents.visible = false
      action.hidden = true
      return
    }
    const { cases: progress, season } = campaign.state
    const key = [room, progress?.guest, progress?.parcels, season?.step].join('/')
    if (previous !== key) {
      previous = key
      documents.count = 0
      for (const id of ids) {
        const item = evidenceFor(campaign.state, id)
        if (item?.room === room) folder(item)
      }
      documents.visible = documents.count > 0
      documents.instanceMatrix.needsUpdate = true
      if (documents.instanceColor) documents.instanceColor.needsUpdate = true
      documents.computeBoundingSphere()
    }
    const found = nearby(room)
    action.hidden = !found
    action.disabled = busy || !world.usable()
    if (found && action.textContent !== found.item.label) action.textContent = found.item.label
  }
}

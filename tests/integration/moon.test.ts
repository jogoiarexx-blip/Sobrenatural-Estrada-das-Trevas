import { expect, test, vi } from 'vitest'
import { BoxGeometry, InstancedMesh, Mesh, Texture } from 'three'
import { readFileSync } from 'node:fs'
import { parseInterior } from '../../src/world/blackwood/interior-data'
import { createInteriorView } from '../../src/world/blackwood/interior-view'
import { silentCreekPlaces, ravenFallsPlaces } from '../../src/world/region/places'
import { applyCampaign, decodeCampaign, encodeCampaign, newCampaign } from '../../src/missions/campaign'
import type { Campaign } from '../../src/missions/campaign'
import { barClue, moonGoal, moonTarget, onShift } from '../../src/missions/moon'
import type { StoryAction, Season } from '../../src/missions/season'
import { emptyRelations } from '../../src/network/relations'

function chapter(): Campaign {
  let state = newCampaign(1050)
  for (const sign of [0, 1]) state = applyCampaign(state, { type: 'fixed-evidence', species: 'wendigo', sign })
  for (const species of ['wendigo', 'fantasma'] as const) state = applyCampaign(state, { type: 'fixed-settle', species })
  return { ...state, season: { step: 3, clues: 0, witness: 'guardioes' }, cases: { guest: 1, parcels: 0 } }
}
const book = { kind: 'moon', step: 3, room: 'fazenda', position: { x: 1.43, z: 2.4 }, take: 'book' } as const
const witness = { kind: 'moon', step: 4, room: 'bar', position: { x: .1, z: -2.1 }, minute: 1200, take: 'witness' } as const
const ledger = { ...witness, minute: 1380, take: 'ledger' } as const
const seal = { kind: 'moon', step: 4, room: 'igreja', position: { x: 0, z: -4.5 }, take: 'seal', notes: ['Grave','Agudo','Médio'] } as const
const rescue = { kind: 'moon', step: 4, room: 'igreja', position: seal.position, take: 'freed' } as const
function act(state: Campaign, action: StoryAction) {
  return applyCampaign(state, { type: 'story', action })
}

test('Silent Creek • duas fontes, save a cada etapa, recompensa única e missões paralelas intactas', () => {
  for (const account of [witness, ledger]) {
    const original = chapter()
    let state = original
    const send = (action: StoryAction) => {
      const next = act(state, action)
      expect(next).not.toBe(state)
      expect(act(next, action)).toBe(next)
      state = decodeCampaign(encodeCampaign(next))!
      expect(state).toEqual(next)
    }
    expect(moonGoal(state.season!)?.destination).toBe('farm')
    send(book)
    expect(moonGoal(state.season!)?.destination).toBe('bar')
    send(account)
    const note = barClue(state.season!)
    send(seal)
    expect(barClue(state.season!)).toBe(note)
    expect(moonGoal(state.season!)?.destination).toBe('cemetery')
    send({ kind: 'sign', step: 4, sign: 1 })
    expect(act(state, rescue)).toBe(state)
    send({ kind: 'sign', step: 4, sign: 0 })
    expect(moonGoal(state.season!)?.destination).toBe('church')
    send(rescue)
    expect(state.season).toEqual({ step: 5, clues: 0, witness: 'guardioes', moon: 'freed' })
    expect(state.relations?.regions.silent).toBe(6)
    expect(state.cases).toEqual(original.cases)
    expect(state.wallet).toBe(original.wallet)
    expect(state.progression).toEqual(original.progression)
    expect(moonGoal(state.season!)).toBeUndefined()
    expect(moonTarget(state.season, 'fazenda', book.position)).toBeUndefined()
  }
})

test('Silent Creek • aceita a corrente já recolhida, preserva vestígios e a rota anterior', () => {
  let state = act(chapter(), { kind: 'report', step: 3, position: { x: 21, z: -856 } })
  for (const sign of [0, 1]) state = act(state, { kind: 'sign', step: 4, sign })
  state = act(state, { ...book, step: 4 })
  expect(state.season?.clues).toBe(3)
  expect(act(state, seal)).toBe(state)
  const original = act(state, { kind: 'clear', step: 4 })
  expect(decodeCampaign(encodeCampaign(original))?.season?.step).toBe(5)
  state = act(act(state, witness), seal)
  state = { ...state, relations: { ...emptyRelations, regions: { silent: 99 } } }
  expect(act(state, rescue).relations?.regions.silent).toBe(100)
})

test('Silent Creek • horário, aproximação, sala e ordem dos toques são validados', () => {
  expect([599, 600, 1379, 1380, 1440 + 600].map(onShift)).toEqual([false, true, true, false, true])
  const farm = chapter()
  expect(act(farm, { ...book, room: 'igreja' })).toBe(farm)
  expect(act(farm, { ...book, position: { x: 0, z: 0 } })).toBe(farm)
  const bar = act(farm, book)
  for (const invalid of [{ ...witness, minute: 1380 }, { ...ledger, minute: 1379 },
    { ...witness, position: { x: 0, z: -4.6 } }, { ...witness, minute: NaN }]) expect(act(bar, invalid)).toBe(bar)
  const altar = act(bar, witness)
  expect(act(altar, { ...seal, notes: ['Grave', 'Médio', 'Agudo'] })).toBe(altar)
  expect(act(altar, { ...seal, notes: ['Grave'] })).toBe(altar)
  expect(act(altar, { ...seal, position: { x: 0, z: -6.6 } })).toBe(altar)
  expect(act(altar, rescue)).toBe(altar)
})

test('Silent Creek • rejeita estados impossíveis mesmo com hash recalculado', () => {
  const state = chapter()
  expect(decodeCampaign(encodeCampaign(state))).toEqual(state)
  for (const fields of [{ moon: 'seal' }, { step: 4, moon: 'freed' }, { step: 4, moon: 'errado' }]) {
    const season = { ...state.season, ...fields } as Season
    expect(decodeCampaign(encodeCampaign({ ...state, season }))).toBeUndefined()
  }
})

test('Silent Creek e Raven Falls • dois lotes por sala, descarte local e preservação do atlas e da caixa', () => {
  const box = new BoxGeometry()
  const atlas = new Texture()
  const shared = vi.fn()
  box.addEventListener('dispose', shared)
  atlas.addEventListener('dispose', shared)
  const stops = ravenFallsPlaces.filter(p => p.id === 'galeria' || p.id === 'estacao' || p.id === 'arquivo-mina')
  for (const place of [...silentCreekPlaces, ...stops]) {
    const raw = JSON.parse(readFileSync('public/' + place.interiorPath, 'utf8'))
    const view = createInteriorView(box, parseInterior(raw, place), atlas)
    expect(view.root.children).toHaveLength(2)
    const released = vi.fn()
    let bytes = 0
    for (const mesh of view.root.children) {
      if (!(mesh instanceof Mesh)) throw Error('Lote inválido')
      mesh.material.addEventListener('dispose', released)
      if (mesh instanceof InstancedMesh) {
        bytes += mesh.instanceMatrix.array.byteLength + mesh.instanceColor!.array.byteLength
        mesh.addEventListener('dispose', released)
      } else {
        bytes += mesh.geometry.index!.array.byteLength
        for (const name in mesh.geometry.attributes) bytes += mesh.geometry.attributes[name]!.array.byteLength
        mesh.geometry.addEventListener('dispose', released)
      }
    }
    expect(bytes).toBeLessThan(256 * 1024)
    if (place.id === 'igreja') expect(bytes).toBeLessThanOrEqual(11020 * 1.1)
    if (place.id === 'iris') {
      const lights = view.root.children.find(child => child instanceof InstancedMesh) as InstancedMesh
      const count = lights.count
      view.setRunning(true)
      expect(lights.count).toBeGreaterThan(count)
      view.setRunning(false)
      expect(lights.count).toBe(count)
    }
    view.dispose()
    expect(released).toHaveBeenCalledTimes(4)
  }
  expect(shared).not.toHaveBeenCalled()
  box.dispose()
  atlas.dispose()
})

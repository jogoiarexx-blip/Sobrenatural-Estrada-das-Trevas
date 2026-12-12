import { expect, it } from 'vitest'
import { applyCampaign, decodeCampaign, encodeCampaign, newCampaign } from '../../src/missions/campaign'
import { broadcastTarget, helena, studio, validBroadcast } from '../../src/missions/broadcast'
import { contacts, emptyRelations } from '../../src/network/relations'
import { nearestDoor } from '../../src/world/blackwood/layout'
import { allLandmarks } from '../../src/world/region/places'
import { planRoute } from '../../src/world/region/gps'
import { roadNodes } from '../../src/world/region/roads'
import { parseInterior } from '../../src/world/blackwood/interior-data'
import { localPath } from '../../src/ai/local-navigation'
import { startMinute } from '../../src/world/environment/cycle'
import radio from '../../public/assets/world/blackwood/radio-interior.json'
import leal from '../../public/assets/world/blackwood/leal-interior.json'

const accept = { type: 'broadcast', room: 'outdoor', step: 'accept', position: contacts.mara.point, minute: startMinute } as const
const record = { type: 'broadcast', room: 'radio', step: 'record', position: { x: 0, z: -1.1 }, dial: 917 } as const
const decide = { type: 'broadcast', room: 'leal', step: 'private', position: { x: 1, z: -.65 } } as const

it('exige presença de Mara, posição, sintonia e sequência corretas', () => {
  const state = newCampaign(1050)
  expect(applyCampaign(state, record)).toBe(state)
  expect(applyCampaign(state, { ...accept, position: contacts.ines.point })).toBe(state)
  const away = { ...state, relations: { ...emptyRelations, active: { id: 1, hunter: 'mara' as const, chance: 85, until: startMinute + 12 } } }
  expect(applyCampaign(away, accept)).toBe(away)
  expect(applyCampaign(away, { ...accept, minute: startMinute + 12 }).broadcast).toBe('accepted')
  const active = applyCampaign(state, accept)
  expect(applyCampaign(active, accept)).toBe(active)
  expect(applyCampaign(active, decide)).toBe(active)
  expect(applyCampaign(active, { ...record, dial: 916 })).toBe(active)
  expect(applyCampaign(active, { ...record, position: { x: 0, z: -3.7 } })).toBe(active)
  expect(applyCampaign(active, { ...record, position: { x: 4, z: -1 } })).toBe(active)
  const tape = applyCampaign(active, record)
  expect(tape.broadcast).toBe('recorded')
  expect(applyCampaign(tape, { ...decide, position: { x: -4, z: 2 } })).toBe(tape)
  expect(applyCampaign(tape, record)).toBe(tape)
})

it('preserva o save anterior e rejeita etapas alteradas', () => {
  const state = newCampaign(1050)
  const old = encodeCampaign(state)
  expect(old).not.toHaveProperty('broadcast')
  expect(decodeCampaign(old)).toEqual(state)
  const active = applyCampaign(state, accept)
  const save = encodeCampaign(active)
  expect(decodeCampaign(save)).toEqual(active)
  expect(decodeCampaign({ ...save, broadcast: 'recorded' })).toBeUndefined()
  expect(decodeCampaign({ ...save, broadcastHash: undefined })).toBeUndefined()
  expect(validBroadcast('toString')).toBe(false)
  expect(validBroadcast('offered')).toBe(false)
})

it.each(['private', 'archive'] as const)('concede reputação uma vez e respeita o teto no final %s', step => {
  const base = { ...newCampaign(1050), cases: { guest: 1, parcels: 2 }, relay: 1 }
  const tape = applyCampaign(applyCampaign(base, accept), record)
  const finish = applyCampaign(tape, { ...decide, step })
  expect(finish.broadcast).toBe(step)
  expect(finish.relations?.regions.blackwood).toBe(step === 'private' ? 8 : undefined)
  expect(finish.relations?.factions.ordem).toBe(step === 'archive' ? 8 : undefined)
  expect(finish).toMatchObject(base)
  const loaded = decodeCampaign(encodeCampaign(finish))!
  expect(loaded).toEqual(finish)
  for (const command of [accept, record, decide, { ...decide, step: 'archive' } as const]) {
    expect(applyCampaign(loaded, command)).toBe(loaded)
  }
  const high = { ...tape, relations: { ...emptyRelations, regions: { blackwood: 98 }, factions: { ordem: 99 } } }
  const rep = applyCampaign(high, { ...decide, step }).relations!
  expect(step === 'private' ? rep.regions.blackwood : rep.factions.ordem).toBe(100)
})

it('liga os destinos à rua e às interações caminháveis nos dois imóveis', () => {
  expect(roadNodes.mara).toMatchObject(contacts.mara.point)
  expect(planRoute({ x: 0, z: 8 }, 'mara')).toEqual([{ ...roadNodes.mara, radius: 2.8 }])
  for (const id of ['radio', 'leal'] as const) {
    const place = allLandmarks.find(item => item.id === id)!
    expect(nearestDoor(place.doors[0]!.outside, allLandmarks)?.place).toBe(place)
    expect(planRoute(roadNodes.mara, id).at(-1)).toMatchObject(roadNodes[id])
    const room = parseInterior({ radio, leal }[id], place)
    const prop = room.furniture.find(item => item.kind === (id === 'radio' ? 'studio' : 'host'))
    expect(prop).toMatchObject(id === 'radio' ? studio : helena)
    const point = id === 'radio' ? record.position : decide.position
    expect(localPath(room.doorways[0]!.spawn, point, room.ground).length).toBeGreaterThan(0)
    expect(broadcastTarget(id, point)).toBe(id)
    expect(broadcastTarget('motel', point)).toBeUndefined()
  }
})

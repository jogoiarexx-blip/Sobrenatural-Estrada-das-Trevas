import { expect, it } from 'vitest'
import { Exploration, hunterIds, isHunterId } from '../../src/characters/exploration'
import { gamepadInput } from '../../src/ui/exploration-input'
import { moveOnGround, trainingBounds } from '../../src/world/training-ground'

const step = 1 / 30
const forward = { right: 0, forward: 1, turn: 0, look: 0, sprint: false }

it('preserva a posição de cada um dos três IDs jogáveis', () => {
  const scene = new Exploration()
  for (const id of hunterIds) {
    scene.select(id)
    scene.step(forward, step)
    expect(scene.hunter.position.z).toBeLessThan(8)
  }
  scene.select('jim')
  expect(scene.hunter.position.z).toBeCloseTo(8 - 3.65 * step)
  expect(scene.hunter.previous).toEqual(scene.hunter.position)
  expect(isHunterId('sam')).toBe(true)
  expect(isHunterId('constructor')).toBe(false)
})

it('normaliza diagonais e usa a direção da câmera', () => {
  const straight = new Exploration()
  const diagonal = new Exploration()
  straight.step(forward, step)
  diagonal.step({ ...forward, right: 1 }, step)
  expect(diagonal.hunter.speed).toBeCloseTo(straight.hunter.speed)
  straight.step({ ...forward, look: Math.PI / 2 }, step)
  expect(straight.hunter.position.x).toBeCloseTo(-3.65 * step)
})

it('bloqueia uma travessia longa no primeiro obstáculo', () => {
  const position = { x: 0, z: 8 }
  moveOnGround(position, { x: 0, z: -30 }, 0.36)
  expect(position.z).toBeCloseTo(-2.14)
  moveOnGround(position, { x: 0, z: -1 }, 0.36)
  expect(position.z).toBeCloseTo(-2.14)
})

it('desliza ao longo da face e contorna o obstáculo lateralmente', () => {
  const position = { x: 0, z: -2.14 }
  moveOnGround(position, { x: 1, z: -1 }, 0.36)
  expect(position).toEqual({ x: 1, z: -2.14 })
  moveOnGround(position, { x: 3, z: -4 }, 0.36)
  expect(position.x).toBe(4)
  expect(position.z).toBeCloseTo(-6.14)
})

it('aplica o limite da área em ambas as coordenadas', () => {
  const position = { x: 0, z: 8 }
  moveOnGround(position, { x: 1000, z: 1000 }, 0.36)
  expect(position.x).toBeCloseTo(trainingBounds.maxX - 0.36)
  expect(position.z).toBeCloseTo(trainingBounds.maxZ - 0.36)
})

it('mapeia direção analógica, zona morta e botão de corrida', () => {
  const pad = {
    axes: [0.09, 0.06, 0.85, 0],
    buttons: Array.from({ length: 16 }, (_, index) => ({ pressed: index === 10 || index === 12 })),
  } as unknown as Gamepad
  expect(gamepadInput(pad)).toMatchObject({ right: 0, forward: 1, sprint: true })
  expect(gamepadInput(pad).turn).toBeLessThan(-0.7)
  expect(gamepadInput()).toEqual({ right: 0, forward: 0, turn: 0, tilt: 0, sprint: false })
})

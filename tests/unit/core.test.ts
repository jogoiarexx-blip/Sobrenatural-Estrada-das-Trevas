import { describe, expect, it } from 'vitest'
import { FixedClock } from '../../src/core/fixed-clock'
import { seededRandom } from '../../src/data/random'
import { sectorRow, selectSectors } from '../../src/world/sector-selection'
import { world } from '../fixtures/manifests'

describe('Relógio de simulação', () => {
  it('avança a 30 Hz com fração para interpolação', () => {
    const clock = new FixedClock()
    const steps: number[] = []
    const advance = (delta: number) => clock.advance(delta, step => steps.push(step))
    expect(advance(0.05)).toBeCloseTo(0.5)
    expect(steps).toEqual([1 / 30])
    expect(advance(1 / 60)).toBeCloseTo(0)
    expect(steps).toHaveLength(2)
  })

  it('limita recuperação e descarta a fração ao pausar', () => {
    const clock = new FixedClock()
    let steps = 0
    const tick = () => { steps += 1 }
    clock.advance(10, tick)
    expect(steps).toBe(4)
    clock.advance(0.03, tick)
    clock.reset()
    clock.advance(0.03, tick)
    clock.advance(NaN, tick)
    clock.advance(-1, tick)
    expect(steps).toBe(4)
  })
})

describe('Seleção de setores', () => {
  it('resolve a fronteira de setores positivos e negativos', () => {
    expect(sectorRow(-64.01)).toBe(-1)
    expect(sectorRow(-64)).toBe(0)
    expect(sectorRow(63.99)).toBe(0)
    expect(sectorRow(64)).toBe(1)
  })

  it('prioriza atual e adjacente na direção do movimento', () => {
    expect(selectSectors(world.sectors, 0, 1).slice(0, 2).map(sector => sector.row)).toEqual([0, 1])
    expect(selectSectors(world.sectors, 0, -1).slice(0, 2).map(sector => sector.row)).toEqual([0, -1])
  })

  it('limita a janela de setores residentes', () => {
    expect(selectSectors(world.sectors, 0, 1)).toHaveLength(9)
    expect(selectSectors(world.sectors, 6 * 128, 1).map(sector => sector.row)).toEqual([6, 5, 4, 3, 2])
  })
})

it('reproduz a sequência da fixture com a mesma seed', () => {
  const sequence = (seed: number) => Array.from({ length: 8 }, seededRandom(seed))
  expect(sequence(1050)).toEqual(sequence(1050))
  expect(sequence(1050)).not.toEqual(sequence(1051))
})

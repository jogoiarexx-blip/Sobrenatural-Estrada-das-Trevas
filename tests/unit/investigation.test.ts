import { describe, expect, it } from 'vitest'
import type { ClueId } from '../../src/investigation/case-file'
import { assess, compare, confirm, decodeJournal, emptyJournal, encodeJournal, mergeRecords, nearestEvidence, record } from '../../src/investigation/journal'

function found(...ids: ClueId[]) {
  return ids.reduce(record, emptyJournal())
}

describe('O Quarto 12', () => {
  it('exige duas categorias de evidência compatível e descarta um rumor', () => {
    const readings = found('bilhete-trilha', 'motel-emf', 'posto-termico')
    const ghost = compare(readings, 'fantasma')
    expect(assess(ghost, 'fantasma')).toMatchObject({ manifestation: true, anchor: false })
    expect(confirm(ghost)).toBe(ghost)
    const wrong = compare(record(ghost, 'motel-chave'), 'demonio')
    expect(assess(wrong, 'demonio')).toMatchObject({ manifestation: true, anchor: false })
    expect(confirm(wrong)).toBe(wrong)
    expect(assess(readings, 'lobisomem').evidence).toEqual([])
  })

  it.each([
    ['motel-emf', 'motel-chave'],
    ['motel-emf', 'cabana-duplicata'],
    ['posto-termico', 'motel-chave'],
    ['posto-termico', 'cabana-duplicata'],
  ] as const)('aceita a combinação %s / %s', (manifestation, anchor) => {
    const solved = confirm(compare(found(manifestation, anchor), 'fantasma'))
    expect(solved.confirmed).toBe('fantasma')
    expect(compare(solved, 'wendigo')).toBe(solved)
    expect(decodeJournal(encodeJournal(solved))).toEqual(solved)
  })

  it('restringe coleta à área e remoção ao registro da pista correspondente', () => {
    const spot = { x: -1.15, z: -0.7 }
    expect(nearestEvidence(spot, 'motel', emptyJournal())?.id).toBe('motel-emf')
    expect(nearestEvidence(spot, 'posto', emptyJournal())).toBeUndefined()
    expect(nearestEvidence({ x: -1.15, z: 1.1 }, 'motel', emptyJournal())).toBeUndefined()
    const state = found('motel-emf')
    expect(record(state, 'motel-emf')).toBe(state)
    expect(nearestEvidence(spot, 'motel', state)).toBeUndefined()
  })

  it('rejeita adulteração, duplicidade, confirmação sem provas e formato desconhecido', () => {
    const state = compare(found('motel-emf'), 'fantasma')
    const valid = encodeJournal(state)
    expect(decodeJournal({ ...valid, schemaVersion: 2 })).toBeUndefined()
    expect(decodeJournal({ ...valid, payload: { ...state, collected: [] } })).toBeUndefined()
    expect(decodeJournal({ ...valid, payload: { ...state, collected: ['missing'] } })).toBeUndefined()
    expect(decodeJournal(encodeJournal({ ...state, collected: ['motel-emf', 'motel-emf'] }))).toBeUndefined()
    expect(decodeJournal(encodeJournal({ ...state, confirmed: 'fantasma' }))).toBeUndefined()
    expect(decodeJournal(null)).toBeUndefined()
  })

  it('incorpora descobertas de outra aba sem sobrepor diagnóstico confirmado', () => {
    const confirmed = confirm(compare(found('motel-emf', 'motel-chave'), 'fantasma'))
    const otherTab = compare(found('bilhete-trilha', 'posto-termico'), 'wendigo')
    expect(mergeRecords(confirmed, otherTab)).toEqual({
      collected: ['bilhete-trilha', 'motel-emf', 'posto-termico', 'motel-chave'],
      hypothesis: 'fantasma',
      confirmed: 'fantasma',
    })
  })
})

import { describe, expect, it } from 'vitest'
import { BINGO_POSITIONS, completedLines, nearestLine, parseBingoImport, type BingoGoal } from '@/lib/bingo'

const goals = (done: number[] = []): BingoGoal[] =>
  BINGO_POSITIONS.map((position) => ({
    position,
    theme: 'health',
    icon: 'target',
    label: `Objectif ${position}`,
    shortLabel: `O${position}`,
    details: '',
    isPrivate: false,
    doneAt: done.includes(position) ? '2026-03-01T10:00:00.000Z' : null,
  }))

const entry = (i: number, extra: Record<string, unknown> = {}) => ({
  theme: 'work',
  icon: 'rocket',
  label: `Essai ${i}`,
  shortLabel: `E${i}`,
  ...extra,
})
const file = (list: unknown[]) => JSON.stringify({ goals: list })
const valid = () => Array.from({ length: 24 }, (_, i) => entry(i))

describe('grille', () => {
  it('compte 24 positions, sans la case centrale', () => {
    expect(BINGO_POSITIONS).toHaveLength(24)
    expect(BINGO_POSITIONS).not.toContain(12)
  })

  it('aucune ligne sans coche', () => {
    expect(completedLines(goals())).toEqual([])
  })

  it('une ligne, une colonne et une diagonale complètes sont comptées', () => {
    expect(completedLines(goals([0, 1, 2, 3, 4]))).toEqual([[0, 1, 2, 3, 4]])
    expect(completedLines(goals([0, 5, 10, 15, 20]))).toEqual([[0, 5, 10, 15, 20]])
    // La case centrale est offerte.
    expect(completedLines(goals([0, 6, 18, 24]))).toEqual([[0, 6, 12, 18, 24]])
  })

  it('carton plein : 12 lignes, plus de ligne à viser', () => {
    const full = goals([...BINGO_POSITIONS])
    expect(completedLines(full)).toHaveLength(12)
    expect(nearestLine(full)).toBeNull()
  })

  it('la ligne la plus proche donne les positions manquantes', () => {
    expect(nearestLine(goals([10, 11, 13]))).toEqual([14])
  })
})

describe('parseBingoImport', () => {
  it('place les 24 objectifs dans l’ordre, en sautant le centre', () => {
    const result = parseBingoImport(file(valid()))
    if (!result.ok) throw new Error(result.error)
    expect(result.goals.map((g) => g.position)).toEqual(BINGO_POSITIONS)
    expect(result.goals[12]).toEqual({
      position: 13,
      theme: 'work',
      icon: 'rocket',
      label: 'Essai 12',
      shortLabel: 'E12',
      details: '',
      isPrivate: false,
      doneAt: null,
    })
  })

  it('reprend détails, privé et date de réalisation', () => {
    const list = valid()
    list[0] = entry(0, { details: ' Suite ', private: true, doneAt: '2026-02-03T08:00:00Z' })
    const result = parseBingoImport(file(list))
    if (!result.ok) throw new Error(result.error)
    expect(result.goals[0]).toMatchObject({ details: 'Suite', isPrivate: true, doneAt: '2026-02-03T08:00:00.000Z' })
  })

  it.each([
    ['du texte', 'pas du JSON', 'Fichier JSON illisible.'],
    ['un autre objet', '{"a":1}', 'Le fichier doit contenir 24 objectifs dans « goals ».'],
    ['23 objectifs', file(valid().slice(1)), 'Le fichier doit contenir 24 objectifs dans « goals ».'],
  ])('refuse %s', (_name, text, error) => {
    expect(parseBingoImport(text)).toEqual({ ok: false, error })
  })

  it.each([
    ['thème inconnu', { theme: 'autre' }],
    ['icône mal nommée', { icon: '<svg>' }],
    ['texte vide', { label: ' ' }],
    ['texte trop long', { label: 'x'.repeat(46) }],
    ['version courte trop longue', { shortLabel: 'x'.repeat(9) }],
    ['détails trop longs', { details: 'x'.repeat(401) }],
    ['date invalide', { doneAt: 'hier' }],
  ])('refuse un objectif avec %s, en donnant son numéro', (_name, extra) => {
    const list = valid()
    list[2] = entry(2, extra)
    const result = parseBingoImport(file(list))
    expect(result).toEqual({ ok: false, error: expect.stringContaining('Objectif 3') })
  })
})

/**
 * Bingo des objectifs de l'année : grille 5×5, 24 objectifs et une case centrale offerte.
 * Les objectifs sont personnels : ils n'existent qu'en base (import), jamais dans le code.
 */

export const BINGO_THEMES = { health: 'Santé', work: 'Pro', personal: 'Perso' } as const
export type BingoTheme = keyof typeof BINGO_THEMES

export const FREE_POSITION = 12
export const BINGO_POSITIONS: number[] = Array.from({ length: 25 }, (_, i) => i).filter((i) => i !== FREE_POSITION)

export const LABEL_MAX = 45
export const SHORT_LABEL_MAX = 8
export const DETAILS_MAX = 400
const ICON_NAME = /^[a-z0-9-]{1,40}$/

export type BingoGoal = {
  position: number
  theme: BingoTheme
  icon: string
  label: string
  shortLabel: string
  details: string
  isPrivate: boolean
  doneAt: string | null
}

export type BingoTexts = Pick<BingoGoal, 'label' | 'shortLabel' | 'details' | 'isPrivate'>

/** 5 lignes, 5 colonnes, 2 diagonales. */
export const BINGO_LINES: number[][] = [
  ...Array.from({ length: 5 }, (_, i) => [0, 1, 2, 3, 4].map((k) => i * 5 + k)),
  ...Array.from({ length: 5 }, (_, i) => [0, 1, 2, 3, 4].map((k) => k * 5 + i)),
  [0, 6, 12, 18, 24],
  [4, 8, 12, 16, 20],
]

function donePositions(goals: readonly BingoGoal[]) {
  return new Set([FREE_POSITION, ...goals.filter((g) => g.doneAt).map((g) => g.position)])
}

export function completedLines(goals: readonly BingoGoal[]): number[][] {
  const done = donePositions(goals)
  return BINGO_LINES.filter((line) => line.every((p) => done.has(p)))
}

/** Positions restantes de la ligne incomplète la plus avancée ; `null` au carton plein. */
export function nearestLine(goals: readonly BingoGoal[]): number[] | null {
  const done = donePositions(goals)
  const missing = BINGO_LINES.map((line) => line.filter((p) => !done.has(p))).filter((m) => m.length > 0)
  return missing.sort((a, b) => a.length - b.length)[0] ?? null
}

/** Textes d'une case, rognés et validés ; une chaîne en retour est le message d'erreur. */
export function cleanTexts(input: Record<string, unknown>): BingoTexts | string {
  const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')
  const label = text(input.label)
  const shortLabel = text(input.shortLabel)
  const details = text(input.details)
  if (!label || label.length > LABEL_MAX) return `Texte requis, ${LABEL_MAX} caractères au plus.`
  if (!shortLabel || shortLabel.length > SHORT_LABEL_MAX) return `Version courte requise, ${SHORT_LABEL_MAX} caractères au plus.`
  if (details.length > DETAILS_MAX) return `Détails : ${DETAILS_MAX} caractères au plus.`
  return { label, shortLabel, details, isPrivate: input.isPrivate === true }
}

export type BingoImport = { ok: true; goals: BingoGoal[] } | { ok: false; error: string }

/**
 * Fichier d'import : `{ "goals": [ … 24 objectifs … ] }`, dans l'ordre de la grille (ligne par ligne,
 * sans la case centrale). Chaque objectif : `theme`, `icon` (nom Lucide), `label`, `shortLabel`, et au
 * choix `details`, `private`, `doneAt` (date ISO).
 */
export function parseBingoImport(source: string): BingoImport {
  let data: unknown
  try {
    data = JSON.parse(source)
  } catch {
    return { ok: false, error: 'Fichier JSON illisible.' }
  }
  const list = (data as { goals?: unknown } | null)?.goals
  if (!Array.isArray(list) || list.length !== BINGO_POSITIONS.length) {
    return { ok: false, error: `Le fichier doit contenir ${BINGO_POSITIONS.length} objectifs dans « goals ».` }
  }

  const goals: BingoGoal[] = []
  for (const [index, raw] of list.entries()) {
    const fail = (reason: string): BingoImport => ({ ok: false, error: `Objectif ${index + 1} : ${reason}` })
    const item = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
    const { theme, icon, doneAt } = item
    if (typeof theme !== 'string' || !Object.hasOwn(BINGO_THEMES, theme)) {
      return fail(`thème inconnu (${Object.keys(BINGO_THEMES).join(', ')}).`)
    }
    if (typeof icon !== 'string' || !ICON_NAME.test(icon)) return fail('nom d’icône invalide.')
    const texts = cleanTexts({ ...item, isPrivate: item.private })
    if (typeof texts === 'string') return fail(texts)
    let done: string | null = null
    if (doneAt != null) {
      const time = typeof doneAt === 'string' ? Date.parse(doneAt) : NaN
      if (Number.isNaN(time)) return fail('date de réalisation invalide.')
      done = new Date(time).toISOString()
    }
    goals.push({ position: BINGO_POSITIONS[index], theme: theme as BingoTheme, icon, ...texts, doneAt: done })
  }
  return { ok: true, goals }
}

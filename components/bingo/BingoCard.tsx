'use client'

import { useEffect, useOptimistic, useState, useTransition, type CSSProperties } from 'react'
import { setBingoDone } from '@/app/actions/bingo'
import { Button } from '@/components/ui/Button'
import {
  BINGO_LINES,
  BINGO_POSITIONS,
  BINGO_THEMES,
  FREE_POSITION,
  completedLines,
  nearestLine,
  type BingoGoal,
  type BingoTheme,
} from '@/lib/bingo'
import { TIME_ZONE } from '@/lib/time'
import { BingoIcon } from './BingoIcon'
import { EditGoalForm } from './EditGoalForm'
import { useDiscreet } from './useDiscreet'

const THEME_COLOR: Record<BingoTheme, string> = {
  health: 'var(--cyan-400)',
  work: 'var(--amber-400)',
  personal: 'var(--pink-400)',
}
const themed = (theme: BingoTheme) => ({ '--c': THEME_COLOR[theme] }) as CSSProperties

const doneDay = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { timeZone: TIME_ZONE, day: 'numeric', month: 'long' }).replace(/^1 /, '1er ')

/** Grille de bingo : compacte dans le widget, avec listes, détails et édition sur la page. */
export function BingoCard({ year, goals: saved, variant }: { year: number; goals: BingoGoal[]; variant: 'widget' | 'page' }) {
  const [goals, setOptimistic] = useOptimistic(saved, (current, change: { position: number; doneAt: string | null }) =>
    current.map((g) => (g.position === change.position ? { ...g, doneAt: change.doneAt } : g)),
  )
  const [discreet, setDiscreet] = useDiscreet()
  const [editing, setEditing] = useState(false)
  const [edited, setEdited] = useState<number | null>(null)
  const [last, setLast] = useState<{ position: number; previous: string | null } | null>(null)
  const [shout, setShout] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  useEffect(() => {
    if (!shout) return
    const timer = setTimeout(() => setShout(null), 2200)
    return () => clearTimeout(timer)
  }, [shout])

  const byPosition = new Map(goals.map((g) => [g.position, g]))
  const secret = (g: BingoGoal) => discreet && g.isPrivate
  const label = (g: BingoGoal) => (secret(g) ? 'Objectif secret' : g.label)
  const short = (g: BingoGoal) => (secret(g) ? 'Secret' : g.shortLabel)

  const lines = completedLines(goals)
  const winning = new Set(lines.flat())
  const next = nearestLine(goals)
  const count = goals.filter((g) => g.doneAt).length
  const page = variant === 'page'

  function write(position: number, doneAt: string | null, value: boolean | string) {
    setError(null)
    startTransition(async () => {
      setOptimistic({ position, doneAt })
      const result = await setBingoDone(year, position, value).catch(() => ({ error: 'Enregistrement impossible, réessaie.' }))
      if (result.error) {
        setError(result.error)
        setLast(null)
        setShout(null)
      }
    })
  }

  function press(goal: BingoGoal) {
    if (editing) return setEdited(goal.position)
    const doneAt = goal.doneAt ? null : new Date().toISOString()
    setLast({ position: goal.position, previous: goal.doneAt })
    if (doneAt) {
      const after = goals.map((g) => (g.position === goal.position ? { ...g, doneAt } : g))
      if (after.every((g) => g.doneAt)) setShout('Carton plein !')
      else if (completedLines(after).length > lines.length) setShout('BINGO !')
    }
    write(goal.position, doneAt, !!doneAt)
  }

  function undo() {
    if (!last) return
    setLast(null)
    setShout(null)
    write(last.position, last.previous, last.previous ?? false)
  }

  const lastGoal = last ? byPosition.get(last.position) : undefined
  const editedGoal = editing && edited != null ? byPosition.get(edited) : undefined

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-ink-300">
          <b className="text-lg tabular-nums text-ink-100">{count}</b> / {BINGO_POSITIONS.length} objectifs ·{' '}
          <b className="text-lg tabular-nums text-ink-100">{lines.length}</b> / {BINGO_LINES.length} lignes
        </p>
        <div className="hud-row">
          {page && (
            <Button
              size="sm"
              icon={editing ? 'check' : 'edit'}
              aria-pressed={editing}
              onClick={() => {
                setEditing(!editing)
                setEdited(null)
              }}
            >
              {editing ? 'Terminer' : 'Modifier'}
            </Button>
          )}
          <Button size="sm" variant={discreet ? 'primary' : 'quiet'} aria-pressed={discreet} onClick={() => setDiscreet(!discreet)}>
            Mode discret
          </Button>
        </div>
      </div>

      {editing && !editedGoal && <p className="text-sm text-ink-300">Choisis une case à modifier.</p>}
      {editedGoal && <EditGoalForm key={editedGoal.position} year={year} goal={editedGoal} onClose={() => setEdited(null)} />}

      <div role="group" aria-label="Grille de bingo" className={`grid w-full grid-cols-5 gap-1 ${page ? 'mx-auto max-w-xl sm:gap-2' : ''}`}>
        {Array.from({ length: 25 }, (_, position) => {
          const goal = byPosition.get(position)
          const ring = winning.has(position) ? 'outline outline-2 -outline-offset-2 outline-ink-100' : ''
          if (position === FREE_POSITION || !goal) {
            return (
              <div key={position} className={`flex aspect-square flex-col items-center justify-center bg-ink-100 text-on-accent ${ring}`}>
                <span className="font-display text-sm font-semibold">{year}</span>
                <span className="text-[10px]">Offerte</span>
              </div>
            )
          }
          return (
            <button
              key={position}
              type="button"
              style={themed(goal.theme)}
              aria-pressed={!!goal.doneAt}
              aria-label={label(goal)}
              title={label(goal)}
              onClick={() => press(goal)}
              className={`flex aspect-square min-w-0 flex-col items-center justify-center gap-1 overflow-hidden border border-[color:var(--c)] p-0.5 ${ring} ${
                goal.doneAt ? 'bg-[color:var(--c)] text-on-accent' : 'bg-hull-700 hover:bg-hull-600'
              } ${editing ? 'border-dashed' : ''}`}
            >
              <BingoIcon name={secret(goal) ? 'lock' : goal.icon} className={`h-5 w-5 ${goal.doneAt ? '' : 'text-[color:var(--c)]'}`} />
              <span className="max-w-full truncate text-[11px] font-semibold">{short(goal)}</span>
            </button>
          )
        })}
      </div>

      {shout && (
        <p role="status" className="hud-bingo-shout">
          {shout}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {lastGoal && (
        <p className="flex items-center justify-between gap-2 text-sm">
          <span className="min-w-0 truncate">
            {lastGoal.doneAt ? 'Fait' : 'Décoché'} : {label(lastGoal)}
          </span>
          <Button size="sm" variant="quiet" icon="undo" onClick={undo}>
            Annuler
          </Button>
        </p>
      )}
      <p className="text-sm text-ink-300">
        {next ? (
          <>
            {lines.length ? 'Prochaine ligne' : 'Ligne la plus proche'} :{' '}
            <b className="text-ink-100">{next.map((p) => (byPosition.has(p) ? short(byPosition.get(p)!) : '')).join(', ')}</b>
          </>
        ) : (
          <b className="text-ink-100">Carton plein. Les 24 objectifs sont faits.</b>
        )}
      </p>

      {page && (
        <div className="grid gap-6 sm:grid-cols-3">
          {(Object.keys(BINGO_THEMES) as BingoTheme[]).map((theme) => {
            const list = goals.filter((g) => g.theme === theme)
            return (
              <section key={theme} aria-label={BINGO_THEMES[theme]} style={themed(theme)}>
                <h2 className="flex justify-between border-b-2 border-[color:var(--c)] pb-2 font-display text-lg font-semibold uppercase text-[color:var(--c)]">
                  {BINGO_THEMES[theme]}
                  <span className="tabular-nums">
                    {list.filter((g) => g.doneAt).length} / {list.length}
                  </span>
                </h2>
                <ul>
                  {list.map((goal) => (
                    <li key={goal.position} className="border-b border-line-500">
                      <button type="button" aria-pressed={!!goal.doneAt} onClick={() => press(goal)} className="flex w-full items-start gap-3 py-3 text-left">
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 h-4 w-4 shrink-0 border-2 border-[color:var(--c)] ${goal.doneAt ? 'bg-[color:var(--c)]' : ''}`}
                        />
                        <span className="min-w-0 break-words">
                          {label(goal)}
                          {goal.details && !secret(goal) && <small className="block whitespace-pre-line text-ink-300">{goal.details}</small>}
                          {goal.doneAt && <small className="block text-[color:var(--c)]">Fait le {doneDay(goal.doneAt)}</small>}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}

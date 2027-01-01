'use client'

import { useState, useTransition, type FormEvent } from 'react'
import { editBingoGoal } from '@/app/actions/bingo'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { DETAILS_MAX, LABEL_MAX, SHORT_LABEL_MAX, type BingoGoal } from '@/lib/bingo'

export function EditGoalForm({ year, goal, onClose }: { year: number; goal: BingoGoal; onClose: () => void }) {
  const [label, setLabel] = useState(goal.label)
  const [shortLabel, setShortLabel] = useState(goal.shortLabel)
  const [details, setDetails] = useState(goal.details)
  const [isPrivate, setPrivate] = useState(goal.isPrivate)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function submit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    startTransition(async () => {
      const result = await editBingoGoal(year, goal.position, { label, shortLabel, details, isPrivate })
      if (result.error) setError(result.error)
      else onClose()
    })
  }

  return (
    <form onSubmit={submit} aria-label="Modifier la case" className="flex flex-col gap-3 border border-cyan-600 p-4">
      <Input label="Texte de la case" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={LABEL_MAX} required autoFocus />
      <Input label="Version courte (8 caractères)" value={shortLabel} onChange={(e) => setShortLabel(e.target.value)} maxLength={SHORT_LABEL_MAX} required />
      <label className="flex flex-col gap-1">
        <span className="hud-label">Détails</span>
        <textarea
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          maxLength={DETAILS_MAX}
          rows={3}
          className="border border-line-500 bg-hull-800 px-3 py-2 text-sm"
        />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={isPrivate} onChange={(e) => setPrivate(e.target.checked)} className="h-4 w-4" />
        Masquer en mode discret
      </label>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <div className="hud-row">
        <Button type="submit" variant="primary" size="sm" loading={pending}>
          Enregistrer
        </Button>
        <Button variant="quiet" size="sm" onClick={onClose}>
          Annuler
        </Button>
      </div>
    </form>
  )
}

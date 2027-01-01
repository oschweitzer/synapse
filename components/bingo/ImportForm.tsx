'use client'

import { useState, useTransition, type FormEvent } from 'react'
import { importBingo } from '@/app/actions/bingo'
import { Button } from '@/components/ui/Button'

const MAX_BYTES = 100_000

/** Crée la carte d'une année depuis un fichier JSON gardé hors du dépôt. */
export function ImportForm({ year, replace }: { year: number; replace: boolean }) {
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [pending, startTransition] = useTransition()

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!file) return
    setError(null)
    setDone(false)
    if (file.size > MAX_BYTES) return setError('Fichier trop gros.')
    startTransition(async () => {
      const result = await importBingo(year, await file.text())
      if (result.error) setError(result.error)
      else setDone(true)
    })
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1">
        <span className="hud-label">Fichier JSON des 24 objectifs</span>
        <input type="file" accept=".json,application/json" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-sm" />
      </label>
      {replace && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" required className="h-4 w-4" />
          Remplacer la carte actuelle, textes et coches compris
        </label>
      )}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {done && (
        <p role="status" className="text-sm text-ok">
          Carte importée.
        </p>
      )}
      <div>
        <Button type="submit" variant="primary" size="sm" loading={pending} disabled={!file}>
          Importer
        </Button>
      </div>
    </form>
  )
}

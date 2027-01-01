import Link from 'next/link'
import { redirect } from 'next/navigation'
import { BingoCard } from '@/components/bingo/BingoCard'
import { ImportForm } from '@/components/bingo/ImportForm'
import { currentYear, readBingo, type Bingo } from '@/lib/connectors/bingo'
import { createClient } from '@/lib/supabase/server'

export default async function BingoPage({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) redirect('/login')

  const params = await searchParams
  const asked = Number(params.year)
  const year = Number.isInteger(asked) && asked >= 2000 && asked <= 2100 ? asked : currentYear()

  let bingo: Bingo | null = null
  try {
    bingo = await readBingo(year)
  } catch (e) {
    console.error('[bingo] lecture', e)
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-6">
      <header className="mb-6 flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold uppercase tracking-wider">Bingo {year}</h1>
        <Link href="/" className="text-sm text-ink-300 underline">
          Retour au dashboard
        </Link>
      </header>

      <nav aria-label="Années" className="mb-4 flex justify-between text-sm text-ink-300">
        <Link href={`/bingo?year=${year - 1}`} className="underline">
          ← {year - 1}
        </Link>
        <Link href={`/bingo?year=${year + 1}`} className="underline">
          {year + 1} →
        </Link>
      </nav>

      {!bingo && (
        <p role="alert" className="text-sm text-danger">
          Impossible de lire la carte. Réessaie dans un instant.
        </p>
      )}

      {bingo && bingo.goals.length === 0 && (
        <section className="flex flex-col gap-3">
          <p className="text-sm text-ink-300">Pas encore de carte pour {year}.</p>
          <ImportForm key={year} year={year} replace={false} />
        </section>
      )}

      {bingo && bingo.goals.length > 0 && (
        <>
          <BingoCard key={year} year={year} goals={bingo.goals} variant="page" />
          <details className="mt-8">
            <summary className="cursor-pointer text-sm text-ink-300">Remplacer la carte par un import</summary>
            <div className="mt-3">
              <ImportForm key={year} year={year} replace />
            </div>
          </details>
        </>
      )}
    </main>
  )
}

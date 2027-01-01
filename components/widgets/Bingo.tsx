import Link from 'next/link'
import { BingoCard } from '@/components/bingo/BingoCard'
import type { Bingo } from '@/lib/connectors/bingo'

export function BingoWidget({ bingo }: { bingo: Bingo }) {
  if (bingo.goals.length === 0) {
    return (
      <p className="text-sm text-ink-300">
        Pas encore de carte pour {bingo.year}.{' '}
        <Link href="/bingo" className="underline">
          La créer
        </Link>
      </p>
    )
  }
  return (
    <div className="flex flex-col gap-3">
      <BingoCard key={bingo.year} year={bingo.year} goals={bingo.goals} variant="widget" />
      <Link href="/bingo" className="text-sm text-ink-300 underline">
        Ouvrir le bingo
      </Link>
    </div>
  )
}

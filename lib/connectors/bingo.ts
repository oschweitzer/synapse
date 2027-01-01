import { createClient } from '@/lib/supabase/server'
import type { BingoGoal, BingoTheme } from '@/lib/bingo'
import { dayKey } from '@/lib/time'
import type { Tables } from '@/lib/types/synapse'
import type { Connector } from './types'

/** Carte de bingo d'une année (`synapse.bingo_goals`). `goals` vide : pas encore de carte. */
export type Bingo = { year: number; goals: BingoGoal[] }

type Row = Omit<Tables<{ schema: 'synapse' }, 'bingo_goals'>, 'user_id' | 'year' | 'updated_at'>

export function currentYear(now = new Date()) {
  return Number(dayKey(now).slice(0, 4))
}

export async function readBingo(year: number): Promise<Bingo> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .schema('synapse')
    .from('bingo_goals')
    .select('position, theme, icon, label, short_label, details, is_private, done_at')
    .eq('year', year)
    .order('position')
  if (error) throw error

  return {
    year,
    goals: (data as Row[]).map((row) => ({
      position: row.position,
      theme: row.theme as BingoTheme,
      icon: row.icon,
      label: row.label,
      shortLabel: row.short_label,
      details: row.details,
      isPrivate: row.is_private,
      doneAt: row.done_at,
    })),
  }
}

export const bingoConnector: Connector<Bingo> = {
  id: 'bingo',
  async read() {
    return { data: await readBingo(currentYear()), syncedAt: null }
  },
}

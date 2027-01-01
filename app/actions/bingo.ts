'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { BINGO_POSITIONS, cleanTexts, parseBingoImport, type BingoTexts } from '@/lib/bingo'

type Result = { error?: string }

const SAVE_ERROR = 'Enregistrement impossible, réessaie.'
const UNKNOWN = 'Case inconnue.'

const isYear = (year: number) => Number.isInteger(year) && year >= 2000 && year <= 2100
const isCell = (year: number, position: number) => isYear(year) && BINGO_POSITIONS.includes(position)

function revalidate() {
  revalidatePath('/')
  revalidatePath('/bingo')
}

/** Écrit des colonnes sur une case. La RLS limite aux cases de l'utilisateur : aucune ligne = échec. */
async function updateCell(year: number, position: number, values: Record<string, unknown>): Promise<Result> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .schema('synapse')
    .from('bingo_goals')
    .update(values)
    .eq('year', year)
    .eq('position', position)
    .select('position')
  if (error || !data?.length) {
    if (error) console.error('[bingo] enregistrement', error)
    return { error: SAVE_ERROR }
  }
  revalidate()
  return {}
}

/** `true` coche maintenant, `false` décoche, une date ISO rétablit une coche annulée. */
export async function setBingoDone(year: number, position: number, value: boolean | string): Promise<Result> {
  if (!isCell(year, position)) return { error: UNKNOWN }
  let doneAt: string | null = null
  if (value === true) doneAt = new Date().toISOString()
  else if (value !== false) {
    const time = typeof value === 'string' ? Date.parse(value) : NaN
    if (Number.isNaN(time)) return { error: 'Date invalide.' }
    doneAt = new Date(time).toISOString()
  }
  return updateCell(year, position, { done_at: doneAt })
}

export async function editBingoGoal(year: number, position: number, input: BingoTexts): Promise<Result> {
  if (!isCell(year, position)) return { error: UNKNOWN }
  const texts = cleanTexts({ ...input })
  if (typeof texts === 'string') return { error: texts }
  return updateCell(year, position, {
    label: texts.label,
    short_label: texts.shortLabel,
    details: texts.details,
    is_private: texts.isPrivate,
  })
}

/** Crée ou remplace la carte d'une année à partir du contenu d'un fichier JSON. */
export async function importBingo(year: number, source: string): Promise<Result> {
  if (!isYear(year)) return { error: 'Année invalide.' }
  if (typeof source !== 'string') return { error: 'Fichier JSON illisible.' }
  const parsed = parseBingoImport(source)
  if (!parsed.ok) return { error: parsed.error }

  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) return { error: 'Session expirée, reconnecte-toi.' }
  const userId = auth.user.id

  const { error } = await supabase
    .schema('synapse')
    .from('bingo_goals')
    .upsert(
      parsed.goals.map((goal) => ({
        user_id: userId,
        year,
        position: goal.position,
        theme: goal.theme,
        icon: goal.icon,
        label: goal.label,
        short_label: goal.shortLabel,
        details: goal.details,
        is_private: goal.isPrivate,
        done_at: goal.doneAt,
      })),
      { onConflict: 'user_id,year,position' },
    )
  if (error) {
    console.error('[bingo] import', error)
    return { error: SAVE_ERROR }
  }
  revalidate()
  return {}
}

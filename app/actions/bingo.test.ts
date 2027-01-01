import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { BINGO_POSITIONS } from '@/lib/bingo'
import { mockServerClient, testUser } from '@/test/supabase-mock'
import { editBingoGoal, importBingo, setBingoDone } from './bingo'

vi.mock('@/lib/supabase/server', () => ({ createClient: vi.fn() }))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))

const NOW = new Date('2027-01-15T10:00:00Z')
const SAVE_ERROR = { error: 'Enregistrement impossible, réessaie.' }
const texts = { label: ' Essai ', shortLabel: 'Essai', details: '', isPrivate: false }
const file = JSON.stringify({
  goals: BINGO_POSITIONS.map((i) => ({ theme: 'work', icon: 'rocket', label: `Essai ${i}`, shortLabel: `E${i}` })),
})

const setup = (result: { data?: unknown; error?: unknown } = { data: [{ position: 0 }] }) =>
  mockServerClient({ user: testUser(), tables: { 'synapse.bingo_goals': result } })

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  vi.useRealTimers()
})

describe('setBingoDone', () => {
  it.each([
    [1999, 0, true],
    [2027, 12, true],
    [2027, 25, true],
    [2027, 0, 'hier'],
  ])('refuse %s / %s / %s avant tout appel', async (year, position, value) => {
    expect((await setBingoDone(year, position, value)).error).toBeTruthy()
    expect(createClient).not.toHaveBeenCalled()
  })

  it.each([
    [true, NOW.toISOString()],
    [false, null],
    ['2027-01-02T08:00:00Z', '2027-01-02T08:00:00.000Z'],
  ])('écrit la date pour %s, sur la case visée', async (value, done_at) => {
    const { calls } = setup()
    expect(await setBingoDone(2027, 3, value)).toEqual({})
    expect(calls.find((c) => c.method === 'update')?.args[0]).toEqual({ done_at })
    expect(calls.filter((c) => c.method === 'eq').map((c) => c.args)).toEqual([['year', 2027], ['position', 3]])
    expect(revalidatePath).toHaveBeenCalledWith('/')
    expect(revalidatePath).toHaveBeenCalledWith('/bingo')
  })

  // La RLS ne laisse voir aucune ligne sans session : rien n'est modifié.
  it.each([{ data: [] }, { error: { message: 'boom' } }])('signale un échec (%o)', async (result) => {
    setup(result)
    expect(await setBingoDone(2027, 3, true)).toEqual(SAVE_ERROR)
    expect(revalidatePath).not.toHaveBeenCalled()
  })
})

describe('editBingoGoal', () => {
  it('refuse un texte vide avant tout appel', async () => {
    expect((await editBingoGoal(2027, 0, { ...texts, label: ' ' })).error).toBeTruthy()
    expect(createClient).not.toHaveBeenCalled()
  })

  it('enregistre les textes rognés sans toucher à la coche', async () => {
    const { calls } = setup()
    expect(await editBingoGoal(2027, 0, texts)).toEqual({})
    expect(calls.find((c) => c.method === 'update')?.args[0]).toEqual({
      label: 'Essai',
      short_label: 'Essai',
      details: '',
      is_private: false,
    })
  })
})

describe('importBingo', () => {
  it('refuse un fichier invalide avant tout appel', async () => {
    expect(await importBingo(2027, '{}')).toEqual({ error: 'Le fichier doit contenir 24 objectifs dans « goals ».' })
    expect(createClient).not.toHaveBeenCalled()
  })

  it('refuse sans session', async () => {
    mockServerClient({ user: null })
    expect(await importBingo(2027, file)).toEqual({ error: 'Session expirée, reconnecte-toi.' })
  })

  it('remplace la carte en un seul upsert des 24 cases', async () => {
    const { calls } = setup({ data: null })
    expect(await importBingo(2027, file)).toEqual({})
    const upsert = calls.filter((c) => c.method === 'upsert')
    expect(upsert).toHaveLength(1)
    expect(upsert[0].args[0]).toHaveLength(24)
    expect((upsert[0].args[0] as unknown[])[0]).toEqual({
      user_id: 'u1',
      year: 2027,
      position: 0,
      theme: 'work',
      icon: 'rocket',
      label: 'Essai 0',
      short_label: 'E0',
      details: '',
      is_private: false,
      done_at: null,
    })
    expect(upsert[0].args[1]).toEqual({ onConflict: 'user_id,year,position' })
  })
})

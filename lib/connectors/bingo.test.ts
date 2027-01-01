import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { bingoConnector, readBingo } from '@/lib/connectors/bingo'
import { mockServerClient, testUser } from '@/test/supabase-mock'

vi.mock('@/lib/supabase/server', () => ({ createClient: vi.fn() }))

const row = {
  position: 0,
  theme: 'work',
  icon: 'rocket',
  label: 'Essai',
  short_label: 'Essai',
  details: '',
  is_private: true,
  done_at: '2027-02-01T10:00:00+00:00',
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  // 00:30 à Paris : l'année a déjà changé.
  vi.setSystemTime(new Date('2026-12-31T23:30:00Z'))
})
afterEach(() => {
  vi.useRealTimers()
})

describe('bingo', () => {
  it('lit la carte de l’année courante (Europe/Paris)', async () => {
    const { calls } = mockServerClient({ user: testUser(), tables: { 'synapse.bingo_goals': { data: [row] } } })
    const { data } = await bingoConnector.read('u1')
    expect(calls).toContainEqual(expect.objectContaining({ method: 'eq', args: ['year', 2027] }))
    expect(data).toEqual({
      year: 2027,
      goals: [
        {
          position: 0,
          theme: 'work',
          icon: 'rocket',
          label: 'Essai',
          shortLabel: 'Essai',
          details: '',
          isPrivate: true,
          doneAt: '2027-02-01T10:00:00+00:00',
        },
      ],
    })
  })

  it('sans carte : liste vide', async () => {
    mockServerClient({ user: testUser(), tables: { 'synapse.bingo_goals': { data: [] } } })
    expect(await readBingo(2028)).toEqual({ year: 2028, goals: [] })
  })

  it('relance l’erreur Supabase', async () => {
    mockServerClient({ user: testUser(), tables: { 'synapse.bingo_goals': { error: { message: 'boom' } } } })
    await expect(readBingo(2027)).rejects.toEqual({ message: 'boom' })
  })
})

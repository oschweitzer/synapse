// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { importBingo } from '@/app/actions/bingo'
import { ImportForm } from './ImportForm'

vi.mock('@/app/actions/bingo', () => ({ importBingo: vi.fn() }))

const file = new File(['{"goals":[]}'], 'bingo.json', { type: 'application/json' })

async function send(replace = false) {
  const user = userEvent.setup()
  render(<ImportForm year={2027} replace={replace} />)
  await user.upload(screen.getByLabelText('Fichier JSON des 24 objectifs'), file)
  if (replace) await user.click(screen.getByRole('checkbox'))
  await user.click(screen.getByRole('button', { name: 'Importer' }))
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('ImportForm', () => {
  it('envoie le contenu du fichier pour l’année', async () => {
    vi.mocked(importBingo).mockResolvedValue({})
    await send(true)
    expect(importBingo).toHaveBeenCalledWith(2027, '{"goals":[]}')
    expect(await screen.findByRole('status')).toHaveTextContent('Carte importée.')
  })

  it('affiche l’erreur de l’action', async () => {
    vi.mocked(importBingo).mockResolvedValue({ error: 'Objectif 1 : nom d’icône invalide.' })
    await send()
    expect(await screen.findByRole('alert')).toHaveTextContent('Objectif 1')
  })
})

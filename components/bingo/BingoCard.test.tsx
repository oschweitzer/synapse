// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { editBingoGoal, setBingoDone } from '@/app/actions/bingo'
import { BINGO_POSITIONS, type BingoGoal } from '@/lib/bingo'
import { BingoCard } from './BingoCard'

vi.mock('@/app/actions/bingo', () => ({ setBingoDone: vi.fn(), editBingoGoal: vi.fn() }))
vi.mock('./BingoIcon', () => ({ BingoIcon: ({ name }: { name: string }) => <svg data-icon={name} /> }))

const goals = (done: number[] = []): BingoGoal[] =>
  BINGO_POSITIONS.map((position) => ({
    position,
    theme: 'health',
    icon: 'target',
    label: `Objectif ${position}`,
    shortLabel: `O${position}`,
    details: `Détail ${position}`,
    isPrivate: position === 1,
    doneAt: done.includes(position) ? '2027-03-01T10:00:00.000Z' : null,
  }))

const cell = (name: string) => screen.getByRole('button', { name })

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
})

describe('BingoCard', () => {
  it('affiche 24 cases, le score et la case offerte', () => {
    render(<BingoCard year={2027} goals={goals([0])} variant="widget" />)
    expect(screen.getByRole('group', { name: 'Grille de bingo' }).querySelectorAll('button')).toHaveLength(24)
    expect(screen.getByText('Offerte')).toBeInTheDocument()
    expect(cell('Objectif 0')).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('button', { name: 'Modifier' })).not.toBeInTheDocument()
  })

  it('cocher enregistre, et annuler rétablit', async () => {
    vi.mocked(setBingoDone).mockResolvedValue({})
    const user = userEvent.setup()
    render(<BingoCard year={2027} goals={goals()} variant="widget" />)
    await user.click(cell('Objectif 3'))
    expect(setBingoDone).toHaveBeenLastCalledWith(2027, 3, true)
    await user.click(cell('Annuler'))
    expect(setBingoDone).toHaveBeenLastCalledWith(2027, 3, false)
  })

  it('annuler un décochage rétablit la date d’origine', async () => {
    vi.mocked(setBingoDone).mockResolvedValue({})
    const user = userEvent.setup()
    render(<BingoCard year={2027} goals={goals([3])} variant="widget" />)
    await user.click(cell('Objectif 3'))
    await user.click(cell('Annuler'))
    expect(setBingoDone).toHaveBeenLastCalledWith(2027, 3, '2027-03-01T10:00:00.000Z')
  })

  it('une ligne complétée est annoncée', async () => {
    vi.mocked(setBingoDone).mockResolvedValue({})
    render(<BingoCard year={2027} goals={goals([0, 1, 2, 3])} variant="widget" />)
    await userEvent.setup().click(cell('Objectif 4'))
    expect(screen.getByText('BINGO !')).toBeInTheDocument()
  })

  it('échec : case rétablie et erreur affichée', async () => {
    vi.mocked(setBingoDone).mockResolvedValue({ error: 'Enregistrement impossible, réessaie.' })
    render(<BingoCard year={2027} goals={goals()} variant="widget" />)
    await userEvent.setup().click(cell('Objectif 3'))
    expect(await screen.findByRole('alert')).toHaveTextContent('Enregistrement impossible')
    expect(cell('Objectif 3')).toHaveAttribute('aria-pressed', 'false')
  })

  it('le mode discret masque les objectifs privés, détails compris, et reste mémorisé', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<BingoCard year={2027} goals={goals()} variant="page" />)
    await user.click(cell('Mode discret'))
    expect(screen.queryByText('Objectif 1')).not.toBeInTheDocument()
    expect(screen.queryByText('Détail 1')).not.toBeInTheDocument()
    // La case de la grille et la ligne de la liste.
    expect(screen.getAllByRole('button', { name: 'Objectif secret' })).toHaveLength(2)
    unmount()
    render(<BingoCard year={2027} goals={goals()} variant="widget" />)
    expect(cell('Mode discret')).toHaveAttribute('aria-pressed', 'true')
  })

  it('en édition, une case ouvre le formulaire au lieu d’être cochée', async () => {
    vi.mocked(editBingoGoal).mockResolvedValue({})
    const user = userEvent.setup()
    render(<BingoCard year={2027} goals={goals()} variant="page" />)
    await user.click(cell('Modifier'))
    await user.click(cell('Objectif 3'))
    const field = screen.getByLabelText('Texte de la case')
    await user.clear(field)
    await user.type(field, 'Nouveau')
    await user.click(cell('Enregistrer'))
    expect(editBingoGoal).toHaveBeenCalledWith(2027, 3, { label: 'Nouveau', shortLabel: 'O3', details: 'Détail 3', isPrivate: false })
    expect(setBingoDone).not.toHaveBeenCalled()
  })
})

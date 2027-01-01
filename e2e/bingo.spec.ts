import { test, expect } from '@playwright/test'
import { resetDatabase } from './support/db'
import { STORAGE_STATE } from './support/env'

test.beforeAll(async () => {
  await resetDatabase()
})

test.use({ storageState: STORAGE_STATE.allowed })

// Objectifs inventés : aucun objectif réel dans le dépôt.
const goals = Array.from({ length: 24 }, (_, i) => ({
  theme: ['health', 'work', 'personal'][i % 3],
  icon: 'target',
  label: `Objectif d’essai ${i + 1}`,
  shortLabel: `Essai${i + 1}`,
  private: i === 1,
}))

test('importer la carte, cocher, masquer en mode discret, relire après rechargement', async ({ page }) => {
  const grid = page.getByRole('group', { name: 'Grille de bingo' })
  const first = grid.getByRole('button', { name: 'Objectif d’essai 1', exact: true })

  await test.step('importer la carte', async () => {
    await page.goto('/bingo')
    await page.getByLabel('Fichier JSON des 24 objectifs').setInputFiles({
      name: 'bingo.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ goals })),
    })
    await page.getByRole('button', { name: 'Importer' }).click()
    await expect(grid.getByRole('button')).toHaveCount(24)
  })

  await test.step('cocher une case', async () => {
    await first.click()
    await expect(first).toHaveAttribute('aria-pressed', 'true')
  })

  await test.step('recharger : la coche est relue depuis la base', async () => {
    await expect(async () => {
      await page.reload()
      await expect(first).toHaveAttribute('aria-pressed', 'true', { timeout: 1000 })
    }).toPass()
  })

  await test.step('le mode discret masque l’objectif privé et reste mémorisé', async () => {
    await page.getByRole('button', { name: 'Mode discret' }).click()
    await expect(grid.getByRole('button', { name: 'Objectif secret' })).toBeVisible()
    await page.reload()
    await expect(grid.getByRole('button', { name: 'Objectif secret' })).toBeVisible()
    await expect(page.getByText('Objectif d’essai 2', { exact: true })).toHaveCount(0)
  })
})

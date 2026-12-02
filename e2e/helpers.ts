import { expect, type Page } from '@playwright/test'

export const cell = (page: Page, grid: string, label: string) =>
  page.locator(`[role=grid][aria-label^="${grid}"] [aria-label^="${label},"]`)

export const shotCount = (page: Page, grid: string) =>
  page.locator(`[role=grid][aria-label^="${grid}"] .cell:is(.miss, .hit, .sunk)`).count()

export async function startRandomGame(page: Page, query = 'seed=42&aiDelay=300') {
  await page.goto(`/?${query}`)
  await page.getByRole('button', { name: 'Randomize' }).click()
  await page.getByRole('button', { name: 'Start battle' }).click()
  await expect(page.getByText('Your turn.')).toBeVisible()
}

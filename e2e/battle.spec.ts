import { expect, test } from '@playwright/test'
import { cell, shotCount, startRandomGame } from './helpers'

test('clicks during the AI turn are ignored', async ({ page }) => {
  await startRandomGame(page, 'seed=42&aiDelay=1500')
  await cell(page, 'Enemy dunes', 'A1').click()
  // force: Playwright would otherwise wait for aria-disabled cells to become enabled.
  await cell(page, 'Enemy dunes', 'B2').click({ force: true })
  await cell(page, 'Enemy dunes', 'C3').click({ force: true })
  expect(await shotCount(page, 'Enemy dunes')).toBe(1)
  await expect(page.getByText('Your turn.')).toBeVisible()
  expect(await shotCount(page, 'Enemy dunes')).toBe(1)
  expect(await shotCount(page, 'Your dunes')).toBe(1)
})

test('firing on the same cell twice does nothing', async ({ page }) => {
  await startRandomGame(page)
  await cell(page, 'Enemy dunes', 'A1').click()
  await expect(page.getByText('Your turn.')).toBeVisible()
  await cell(page, 'Enemy dunes', 'A1').click()
  await expect(page.getByText('Your turn.')).toBeVisible()
  await page.waitForTimeout(500)
  expect(await shotCount(page, 'Enemy dunes')).toBe(1)
  expect(await shotCount(page, 'Your dunes')).toBe(1)
})

test('restarting mid-game cancels the pending AI move', async ({ page }) => {
  await startRandomGame(page)
  await cell(page, 'Enemy dunes', 'E5').click()
  await page.getByRole('button', { name: 'New game' }).click()
  await page.getByRole('button', { name: 'Start battle' }).click()
  await page.waitForTimeout(800)
  expect(await shotCount(page, 'Enemy dunes')).toBe(0)
  expect(await shotCount(page, 'Your dunes')).toBe(0)
  await expect(page.locator('.log li')).toHaveCount(1)
})

test('keyboard: arrows move, Enter fires', async ({ page }) => {
  await startRandomGame(page)
  await cell(page, 'Enemy dunes', 'A1').focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(cell(page, 'Enemy dunes', 'B2')).toHaveClass(/miss|hit/)
})

test('a full game reaches the end screen and Play again resets', async ({ page }) => {
  test.setTimeout(120_000)
  await startRandomGame(page, 'seed=7&aiDelay=0')
  const cols = 'ABCDEFGHIJ'
  let sawWarning = false
  let sawStrike = false
  for (let i = 0; i < 100; i++) {
    if (await page.getByRole('dialog').isVisible()) break
    const label = `${cols[i % 10]}${Math.floor(i / 10) + 1}`
    const target = cell(page, 'Enemy dunes', label)
    if (await target.evaluate((el) => /miss|hit|sunk/.test(el.className))) continue
    await expect(page.getByText('Your turn.').or(page.getByRole('dialog'))).toBeVisible()
    if (await page.getByRole('dialog').isVisible()) break
    await target.click()
    sawWarning ||= (await page.locator('.cell.worm-warning').count()) > 0
    sawStrike ||= (await page.locator('.cell.worm-strike').count()) > 0
  }
  await expect(page.getByRole('dialog')).toBeVisible()
  expect(sawWarning).toBe(true)
  expect(sawStrike).toBe(true)
  await page.getByRole('button', { name: 'Play again' }).click()
  await expect(page.getByRole('heading', { name: 'Deploy your fleet' })).toBeVisible()
})

test('layout fits the viewport without horizontal scrolling', async ({ page }) => {
  await startRandomGame(page)
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
})

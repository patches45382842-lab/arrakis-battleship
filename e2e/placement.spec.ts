import { expect, test } from '@playwright/test'
import { cell } from './helpers'

test('rejects ships off the edge and overlapping, accepts flush placements', async ({ page }) => {
  await page.goto('/')
  const status = page.locator('.placement .status')
  await cell(page, 'Your dunes', 'G1').click()
  await expect(status).toHaveText('That runs off the edge of the dunes.')
  await cell(page, 'Your dunes', 'F1').click()
  await expect(status).toHaveText('Sandcrawler placed.')
  await page.keyboard.press('r')
  await cell(page, 'Your dunes', 'J8').click()
  await expect(status).toHaveText('That runs off the edge of the dunes.')
  await cell(page, 'Your dunes', 'J7').click()
  await expect(status).toHaveText('Carryall placed.')
  // Spice Harvester vertical from E1 is clear; from J5 it would cross the Carryall at J7.
  await cell(page, 'Your dunes', 'J5').click()
  await expect(status).toHaveText('That overlaps another vessel.')
  await expect(page.locator('.placement .cell.ship')).toHaveCount(9)
})

test('every ship cell is drawn as a ship', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Randomize' }).click()
  const ships = page.locator('.placement .cell.ship')
  await expect(ships).toHaveCount(17)
  const colours = await ships.evaluateAll((els) =>
    els.map((el) => getComputedStyle(el).backgroundImage + getComputedStyle(el).backgroundColor),
  )
  expect(new Set(colours).size).toBe(1)
})

test('start is disabled until the whole fleet is placed', async ({ page }) => {
  await page.goto('/')
  const start = page.getByRole('button', { name: 'Start battle' })
  await expect(start).toBeDisabled()
  await page.getByRole('button', { name: 'Randomize' }).click()
  await expect(start).toBeEnabled()
  await page.getByRole('button', { name: 'Clear' }).click()
  await expect(start).toBeDisabled()
})

test('clicking a placed ship rotates it, even when that ship is selected', async ({ page }) => {
  await page.goto('/')
  const status = page.locator('.placement .status')
  await cell(page, 'Your dunes', 'A1').click()
  await expect(status).toHaveText('Sandcrawler placed.')
  await page.getByRole('button', { name: /Sandcrawler/ }).click()
  await cell(page, 'Your dunes', 'C1').click()
  await expect(status).toHaveText('Sandcrawler rotated.')
  await expect(cell(page, 'Your dunes', 'A5')).toHaveClass(/ship/)
  await expect(cell(page, 'Your dunes', 'B1')).not.toHaveClass(/ship/)
})

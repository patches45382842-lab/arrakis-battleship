import { expect, test } from '@playwright/test'
import { coordLabel } from '../src/game'
import { cell } from './helpers'
import { findWormFinish } from './wormPlan'

test('the worm re-strikes hit cells harmlessly and can sink the last ship', async ({ page }) => {
  test.setTimeout(120_000)
  const plan = findWormFinish()
  await page.goto(`/?seed=${plan.seed}&aiDelay=0`)
  for (const label of ['A1', 'A3', 'A5', 'A7', 'A9']) await cell(page, 'Your dunes', label).click()
  await page.getByLabel('Easy (random shots)').check()
  await page.getByRole('button', { name: 'Start battle' }).click()

  const yourTurn = page.getByText('Your turn.')
  for (const shot of plan.shots) {
    await expect(yourTurn).toBeVisible()
    await cell(page, 'Enemy dunes', coordLabel(shot)).click()
  }

  await expect(page.getByRole('heading', { name: 'Victory' })).toBeVisible()
  const expected = plan.final.log
    .slice(-40)
    .reverse()
    .map((e) => `T${e.round} ${e.text}`)
  expect(await page.locator('.log li').allInnerTexts()).toEqual(expected)
  expect(expected.slice(0, 3).join('\n')).toMatch(/Enemy Ornithopter: Lost to the desert\./)
  expect(expected.slice(0, 4).join('\n')).toMatch(/Shai-Hulud rises/)
})

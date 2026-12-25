import { expect, type Page } from '@playwright/test'
import { test } from './fixtures'
import { playBoardMove } from './board'

const LONG_OPENING_NAME =
  'Sicilian Defense: Najdorf Variation, English Attack, Classical Main Line with Be7 and O-O'

async function mockOpeningName(page: Page, name: string) {
  await page.route('https://explorer.lichess.ovh/masters**', async (route) => {
    await route.fulfill({
      json: { opening: { eco: 'B90', name } },
    })
  })
  await page.route('https://explorer.lichess.org/masters**', async (route) => {
    await route.fulfill({
      json: { opening: { eco: 'B90', name } },
    })
  })
}

test('truncates a long suggested opening name with ellipsis', async ({ page }) => {
  await mockOpeningName(page, LONG_OPENING_NAME)

  for (const viewport of [
    { width: 1280, height: 800 },
    { width: 390, height: 844 },
    { width: 320, height: 568 },
  ]) {
    await page.setViewportSize(viewport)
    await page.goto('/create')
    await expect(page.locator('.board-wrap:not(.mini) .cg-wrap')).toBeVisible()
    await playBoardMove(page, 'e2', 'e4')

    const suggestion = page.getByRole('button', { name: LONG_OPENING_NAME })
    await expect(suggestion).toBeVisible()

    const panel = page.locator('.side-panel')
    const panelBox = await panel.boundingBox()
    const buttonBox = await suggestion.boundingBox()
    expect(panelBox).not.toBeNull()
    expect(buttonBox).not.toBeNull()
    expect(buttonBox!.x).toBeGreaterThanOrEqual(panelBox!.x - 1)
    expect(buttonBox!.x + buttonBox!.width).toBeLessThanOrEqual(panelBox!.x + panelBox!.width + 1)

    const label = suggestion.locator('.create-opening-name-label')
    expect(await label.evaluate((el) => getComputedStyle(el).textOverflow)).toBe('ellipsis')
    if (viewport.width <= 390) {
      expect(await label.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true)
    }

    await suggestion.click()
    await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue(LONG_OPENING_NAME)
  }
})

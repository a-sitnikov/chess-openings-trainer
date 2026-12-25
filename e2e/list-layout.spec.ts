import { expect, type Page } from '@playwright/test'
import { test } from './fixtures'
import { playBoardMove } from './board'

const LONG_REPERTOIRE_NAME =
  'Sicilian Defense: Najdorf Variation, English Attack, Classical Main Line with Be7 and O-O'

async function createLongNameRepertoire(page: Page) {
  await page.goto('/')
  await page.getByRole('link', { name: 'Create' }).click()
  await expect(page.locator('.board-wrap:not(.mini) .cg-wrap')).toBeVisible()
  await playBoardMove(page, 'e2', 'e4')
  await page.getByRole('textbox', { name: 'Name' }).fill(LONG_REPERTOIRE_NAME)
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page).toHaveURL(/\/edit\//)
  await page.getByRole('banner').getByRole('link', { name: 'Chess Openings Trainer' }).click()
  await expect(page.locator('.list-repertoire-title')).toBeVisible()
}

test('truncates a long repertoire name and keeps the color visible', async ({ page }) => {
  await createLongNameRepertoire(page)

  for (const viewport of [
    { width: 1280, height: 800 },
    { width: 390, height: 844 },
    { width: 320, height: 568 },
  ]) {
    await page.setViewportSize(viewport)

    const card = page.locator('.mantine-Card-root').first()
    const title = card.locator('.list-repertoire-title')
    const name = card.locator('.list-repertoire-name')
    const color = card.locator('.list-repertoire-color')

    await expect(name).toHaveText(LONG_REPERTOIRE_NAME)
    await expect(color).toHaveText(', white')
    await expect(color).toBeVisible()

    const cardBox = await card.boundingBox()
    const titleBox = await title.boundingBox()
    const colorBox = await color.boundingBox()
    expect(cardBox).not.toBeNull()
    expect(titleBox).not.toBeNull()
    expect(colorBox).not.toBeNull()
    expect(titleBox!.x + titleBox!.width).toBeLessThanOrEqual(cardBox!.x + cardBox!.width + 1)
    expect(colorBox!.x + colorBox!.width).toBeLessThanOrEqual(cardBox!.x + cardBox!.width + 1)

    expect(await name.evaluate((el) => getComputedStyle(el).textOverflow)).toBe('ellipsis')
    if (viewport.width <= 390) {
      expect(await name.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true)
    }
  }
})

import { expect, test, type Page } from '@playwright/test'
import { playBoardMove } from './board'

async function createDefaultRepertoire(page: Page) {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Create repertoire' })).toBeVisible()
  await page.getByRole('button', { name: 'Create repertoire' }).click()
  await expect(page).toHaveURL(/\/edit\//)
  await expect(page.locator('.board-wrap:not(.mini) .cg-wrap')).toBeVisible()
}

test('creates a repertoire and keeps it after reload', async ({ page }) => {
  await createDefaultRepertoire(page)

  await page.getByRole('banner').getByRole('link', { name: 'Repertoires' }).click()
  await expect(page.getByText("Queen's Gambit")).toBeVisible()

  await page.reload()
  await expect(page.getByText("Queen's Gambit")).toBeVisible()
})

test('plays a move on the real board and saves the line', async ({ page }) => {
  await createDefaultRepertoire(page)

  await playBoardMove(page, 'e7', 'e6')
  await expect(page.locator('.move-san', { hasText: /^e6$/ })).toBeVisible()

  await playBoardMove(page, 'b1', 'c3')
  await expect(page.locator('.move-san', { hasText: /^Nc3$/ })).toBeVisible()

  await page.getByRole('button', { name: 'Create new' }).click()
  await expect(page.getByRole('button', { name: 'Saved' })).toBeVisible()
})

test('trains a saved line on the real board', async ({ page }) => {
  await createDefaultRepertoire(page)

  await playBoardMove(page, 'e7', 'e6')
  await playBoardMove(page, 'b1', 'c3')
  await page.getByRole('button', { name: 'Create new' }).click()
  await expect(page.getByRole('button', { name: 'Saved' })).toBeVisible()

  await page.getByRole('banner').getByRole('link', { name: 'Train' }).click()
  await expect(page.getByText('Your move')).toBeVisible()

  await playBoardMove(page, 'e7', 'e6')
  await expect(page.getByText('Your move')).toBeVisible()

  await playBoardMove(page, 'b1', 'c3')
  await expect(page.getByText('Line complete')).toBeVisible()
})

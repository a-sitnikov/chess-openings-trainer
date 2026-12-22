import { expect, test, type Page } from '@playwright/test'
import { playBoardMove } from './board'

async function createDefaultRepertoire(page: Page) {
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Create' })).toBeVisible()
  await page.getByRole('link', { name: 'Create' }).click()
  await expect(page).toHaveURL(/\/create/)
  await expect(page.locator('.board-wrap:not(.mini) .cg-wrap')).toBeVisible()
  await playBoardMove(page, 'd2', 'd4')
  await playBoardMove(page, 'd7', 'd5')
  await playBoardMove(page, 'c2', 'c4')
  await page.getByLabel('Name').fill("Queen's Gambit")
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page).toHaveURL(/\/edit\//)
  await expect(page.locator('.board-wrap:not(.mini) .cg-wrap')).toBeVisible()
}

test('matches the list delete button height to the other action buttons', async ({ page }) => {
  await createDefaultRepertoire(page)
  await page.getByRole('banner').getByRole('link', { name: 'Chess Openings Trainer' }).click()

  const editBox = await page.getByRole('button', { name: 'Edit' }).boundingBox()
  const deleteBox = await page.getByRole('button', { name: "Delete Queen's Gambit" }).boundingBox()
  expect(editBox).not.toBeNull()
  expect(deleteBox).not.toBeNull()
  expect(deleteBox!.height).toBe(editBox!.height)
})

test('creates a repertoire and keeps it after reload', async ({ page }) => {
  await createDefaultRepertoire(page)

  await page.getByRole('banner').getByRole('link', { name: 'Chess Openings Trainer' }).click()
  await expect(page.getByText("Queen's Gambit, white")).toBeVisible()

  await page.reload()
  await expect(page.getByText("Queen's Gambit, white")).toBeVisible()
})

test('keeps the editor panel in place when the repertoire name becomes an input', async ({
  page,
}) => {
  await createDefaultRepertoire(page)

  const start = page.getByText('Start d4 d5 c4 · white')
  const before = await start.boundingBox()
  await page.getByRole('button', { name: "Queen's Gambit" }).click()
  await expect(page.getByLabel('Name')).toBeVisible()
  const after = await start.boundingBox()

  expect(before).not.toBeNull()
  expect(after?.y).toBe(before?.y)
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

  await page.getByRole('banner').getByRole('link', { name: 'Chess Openings Trainer' }).click()
  await page.getByRole('button', { name: 'Train' }).click()
  await expect(page.getByText('Your move')).toBeVisible()

  await playBoardMove(page, 'e7', 'e6')
  await expect(page.getByText('Your move')).toBeVisible()

  await playBoardMove(page, 'b1', 'c3')
  await expect(page.getByText('Line complete')).toBeVisible()
})

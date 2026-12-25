import { expect, type Page } from '@playwright/test'
import { test } from './fixtures'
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

test('keeps list action buttons on one full-width row on mobile', async ({ page }) => {
  await createDefaultRepertoire(page)
  await page.getByRole('banner').getByRole('link', { name: 'Chess Openings Trainer' }).click()

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 320, height: 568 },
  ]) {
    await page.setViewportSize(viewport)
    await expect(page.locator('.list-card')).toHaveCSS('flex-direction', 'column')

    const card = page.locator('.mantine-Card-root').first()
    const edit = card.getByRole('button', { name: 'Edit' })
    const view = card.getByRole('button', { name: 'View' })
    const train = card.getByRole('button', { name: 'Train' })
    const del = card.getByRole('button', { name: "Delete Queen's Gambit" })

    await expect
      .poll(async () => {
        const boxes = await Promise.all(
          [edit, view, train, del].map((button) => button.boundingBox()),
        )
        if (boxes.some((box) => box == null)) return Number.POSITIVE_INFINITY
        const centers = boxes.map((box) => box!.y + box!.height / 2)
        return Math.max(...centers) - Math.min(...centers)
      })
      .toBeLessThan(2)

    const cardBox = await card.boundingBox()
    const editBox = await edit.boundingBox()
    const deleteBox = await del.boundingBox()
    expect(cardBox).not.toBeNull()
    expect(editBox).not.toBeNull()
    expect(deleteBox).not.toBeNull()

    const paddingLeft = await card.evaluate((el) => Number.parseFloat(getComputedStyle(el).paddingLeft))
    const paddingRight = await card.evaluate((el) => Number.parseFloat(getComputedStyle(el).paddingRight))
    expect(Math.abs(editBox!.x - (cardBox!.x + paddingLeft))).toBeLessThan(2)
    expect(Math.abs(deleteBox!.x + deleteBox!.width - (cardBox!.x + cardBox!.width - paddingRight))).toBeLessThan(2)

    for (const button of [edit, view, train]) {
      const labelFits = await button.evaluate((el) => {
        const label = el.querySelector('.mantine-Button-label')
        return label instanceof HTMLElement && label.scrollWidth <= label.clientWidth + 1
      })
      expect(labelFits).toBe(true)
    }
  }
})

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

  const bestMoves = page.getByText('Best moves')
  const before = await bestMoves.boundingBox()
  await page.getByRole('button', { name: "Queen's Gambit" }).click()
  await expect(page.getByRole('textbox', { name: 'Name' })).toBeVisible()
  const after = await bestMoves.boundingBox()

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

  await expect(page.locator('.move-san', { hasText: /^e6$/ })).toBeVisible()
  await expect(page.getByText('Your move')).toBeVisible()

  await playBoardMove(page, 'b1', 'c3')
  await expect(page.getByText('Line complete')).toBeVisible()
})

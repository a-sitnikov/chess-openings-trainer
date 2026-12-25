import { expect, type Page } from '@playwright/test'
import { test } from './fixtures'
import { playBoardMove } from './board'

async function createSavedLine(page: Page) {
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Create' })).toBeVisible()
  await page.getByRole('link', { name: 'Create' }).click()
  await expect(page).toHaveURL(/\/create/)
  await playBoardMove(page, 'd2', 'd4')
  await playBoardMove(page, 'd7', 'd5')
  await playBoardMove(page, 'c2', 'c4')
  await page.getByLabel('Name').fill("Queen's Gambit")
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page).toHaveURL(/\/edit\//)
  await playBoardMove(page, 'e7', 'e6')
  await playBoardMove(page, 'b1', 'c3')
  await page.getByRole('button', { name: 'Create new' }).click()
  await expect(page.getByRole('button', { name: 'Saved' })).toBeVisible()
}

test('opens edit and train from the view chain menu and deletes from that menu', async ({ page }) => {
  await createSavedLine(page)

  await page.getByRole('banner').getByRole('link', { name: 'Chess Openings Trainer' }).click()
  await page.getByRole('button', { name: 'View' }).click()
  await expect(page.getByText("Queen's Gambit · 1 chains")).toBeVisible()

  const card = page.locator('.view-position-card').first()
  const menuButton = page.getByRole('button', { name: 'Chain actions' })
  await expect(menuButton).toHaveCSS('opacity', '0')
  await card.hover()
  await expect(menuButton).toHaveCSS('opacity', '1')
  await expect(menuButton).not.toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)')
  await expect
    .poll(async () =>
      menuButton.evaluate((button) => {
        const buttonRect = button.getBoundingClientRect()
        const pieces = [...(button.parentElement?.querySelectorAll('piece') ?? [])]
        const overlapping = pieces.filter((piece) => {
          const rect = piece.getBoundingClientRect()
          return !(
            rect.right < buttonRect.left ||
            rect.left > buttonRect.right ||
            rect.bottom < buttonRect.top ||
            rect.top > buttonRect.bottom
          )
        })
        if (overlapping.length === 0) return 'no-overlap'
        const buttonZ = Number.parseInt(getComputedStyle(button).zIndex, 10) || 0
        const wrap = button.parentElement?.querySelector('.cg-wrap')
        const wrapZ = wrap ? getComputedStyle(wrap).zIndex : 'auto'
        if (wrapZ !== 'auto') {
          return buttonZ > Number.parseInt(wrapZ, 10) ? 'above' : 'below'
        }
        const pieceZ = Math.max(
          ...overlapping.map((piece) => Number.parseInt(getComputedStyle(piece).zIndex, 10) || 0),
        )
        return buttonZ > pieceZ ? 'above' : 'below'
      }),
    )
    .toBe('above')

  await menuButton.click()
  await expect(page.getByRole('menuitem', { name: 'Edit' })).toBeVisible()
  await expect(page.getByRole('menuitem', { name: 'Train' })).toBeVisible()
  await expect(page.getByRole('menuitem', { name: 'Delete' })).toBeVisible()
  await page.getByText("Queen's Gambit · 1 chains").click()
  await expect(page.getByRole('menuitem', { name: 'Delete' })).toHaveCount(0)
  await page.mouse.move(0, 0)
  await expect(menuButton).toHaveCSS('opacity', '0')

  await card.click()
  await expect(page).toHaveURL(/\/view\//)
  await expect(page.getByText("Queen's Gambit · 1 chains")).toBeVisible()

  await card.hover()
  await menuButton.click()
  await page.getByRole('menuitem', { name: 'Delete' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByText("Queen's Gambit · 1 chains")).toBeVisible()

  await card.hover()
  await menuButton.click()
  await page.getByRole('menuitem', { name: 'Edit' }).click()
  await expect(page).toHaveURL(/\/edit\/.+\?line=e6-Nc3/)
  await expect(page.getByText('Nc3', { exact: true })).toBeVisible()

  await page.getByRole('banner').getByRole('link', { name: 'Chess Openings Trainer' }).click()
  await page.getByRole('button', { name: 'View' }).click()
  await card.hover()
  await menuButton.click()
  await page.getByRole('menuitem', { name: 'Train' }).click()
  await expect(page).toHaveURL(/\/train\/.+\?line=e6-Nc3/)
  await expect(page.getByText('Your move')).toBeVisible()

  await page.getByRole('banner').getByRole('link', { name: 'Chess Openings Trainer' }).click()
  await page.getByRole('button', { name: 'View' }).click()
  await card.hover()
  await menuButton.click()
  await page.getByRole('menuitem', { name: 'Delete' }).click()
  await page.getByRole('button', { name: 'Delete chain' }).click()
  await expect(page.getByText('No saved chains yet.')).toBeVisible()
})

test('uses a light hover button in the light theme', async ({ page }) => {
  await createSavedLine(page)

  await page.getByRole('banner').getByRole('link', { name: 'Chess Openings Trainer' }).click()
  await page.getByRole('link', { name: 'Open settings' }).click()
  await page.getByText('Light', { exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-mantine-color-scheme', 'light')
  await page.getByRole('banner').getByRole('link', { name: 'Chess Openings Trainer' }).click()
  await page.getByRole('button', { name: 'View' }).click()
  await expect(page.getByText("Queen's Gambit · 1 chains")).toBeVisible()

  const card = page.locator('.view-position-card').first()
  const menuButton = page.getByRole('button', { name: 'Chain actions' })
  await card.hover()
  await expect(menuButton).toHaveCSS('opacity', '1')

  const colors = await menuButton.evaluate((button) => {
    const style = getComputedStyle(button)
    return {
      background: style.backgroundColor,
      color: style.color,
    }
  })
  expect(channelAverage(colors.background)).toBeGreaterThan(200)
  expect(channelAverage(colors.color)).toBeLessThan(80)
})

function channelAverage(color: string) {
  const match = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
  if (!match) return 0
  return (Number(match[1]) + Number(match[2]) + Number(match[3])) / 3
}

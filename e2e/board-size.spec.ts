import { expect, type Page } from '@playwright/test'
import { test } from './fixtures'

async function boardSizes(page: Page) {
  return page.evaluate(() => {
    const wrap = document.querySelector('.board-wrap:not(.mini) .cg-wrap')
    const board = document.querySelector('.board-wrap:not(.mini) cg-board')
    if (!wrap || !board) throw new Error('Board is missing')
    const wrapBox = wrap.getBoundingClientRect()
    const boardBox = board.getBoundingClientRect()
    return {
      wrapWidth: wrapBox.width,
      wrapHeight: wrapBox.height,
      boardWidth: boardBox.width,
      boardHeight: boardBox.height,
    }
  })
}

async function expectWrapMatchesBoard(page: Page) {
  await expect(page.locator('.board-wrap:not(.mini) cg-board')).toBeVisible()
  await expect
    .poll(async () => {
      const sizes = await boardSizes(page)
      return Math.max(
        Math.abs(sizes.wrapWidth - sizes.boardWidth),
        Math.abs(sizes.wrapHeight - sizes.boardHeight),
      )
    })
    .toBeLessThan(0.5)
}

test.describe('at 125% scale', () => {
  test.use({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1.25,
  })

  test('keeps the board wrap the same size as the board', async ({ page }) => {
    await page.goto('/create')
    await expectWrapMatchesBoard(page)
    expect((await boardSizes(page)).boardWidth).toBeCloseTo(556.8, 1)
  })
})

test('keeps the mobile board wrap the same size as the board', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/create')
  await expectWrapMatchesBoard(page)
})

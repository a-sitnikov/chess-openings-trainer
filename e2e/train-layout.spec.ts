import { expect, type Page } from '@playwright/test'
import { test } from './fixtures'
import { playBoardMove } from './board'

async function openTrain(page: Page) {
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Create' })).toBeVisible()
  await page.getByRole('link', { name: 'Create' }).click()
  await expect(page.locator('.board-wrap:not(.mini) .cg-wrap')).toBeVisible()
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
  await page.getByRole('banner').getByRole('link', { name: 'Chess Openings Trainer' }).click()
  await page.getByRole('button', { name: 'Train' }).click()
  await expect(page.getByText('Your move')).toBeVisible()
  await expect(page.locator('.train-layout .board-wrap')).toBeVisible()
}

async function trainBoardPlacement(page: Page) {
  return page.evaluate(() => {
    const board = document.querySelector('.train-layout .board-wrap')
    const title = [...document.querySelectorAll('.train-layout p')].find(
      (item) => item.textContent === "Queen's Gambit",
    )
    const line = document.querySelector('.train-layout .move-san')
    const body = document.querySelector('.train-body')
    const actions = document.querySelector('.train-actions')
    if (!board || !title || !line || !body || !actions) {
      throw new Error('Train layout is incomplete')
    }

    const boardBox = board.getBoundingClientRect()
    const titleBox = title.getBoundingClientRect()
    const lineBox = line.getBoundingClientRect()
    const bodyBox = body.getBoundingClientRect()
    const actionsBox = actions.getBoundingClientRect()
    return {
      boardCenterX: boardBox.left + boardBox.width / 2,
      boardCenterY: boardBox.top + boardBox.height / 2,
      boardTop: boardBox.top,
      boardBottom: boardBox.bottom,
      boardLeft: boardBox.left,
      boardRight: boardBox.right,
      titleBottom: titleBox.bottom,
      lineTop: lineBox.top,
      lineBottom: lineBox.bottom,
      bodyTop: bodyBox.top,
      actionsTop: actionsBox.top,
      viewportWidth: document.documentElement.clientWidth,
      viewportHeight: document.documentElement.clientHeight,
    }
  })
}

test('centers the train board on a mobile screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openTrain(page)

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 375, height: 667 },
    { width: 320, height: 568 },
  ]) {
    await page.setViewportSize(viewport)
    await expect
      .poll(async () => {
        const placement = await trainBoardPlacement(page)
        return Math.abs(placement.boardCenterY - placement.viewportHeight / 2)
      })
      .toBeLessThan(1)

    const placement = await trainBoardPlacement(page)
    expect(placement.boardCenterX).toBeCloseTo(placement.viewportWidth / 2, 0)
    expect(placement.boardCenterY).toBeCloseTo(placement.viewportHeight / 2, 0)
    expect(placement.lineTop).toBeGreaterThanOrEqual(placement.titleBottom)
    expect(placement.boardTop).toBeGreaterThanOrEqual(placement.lineBottom)
    expect(placement.boardBottom).toBeLessThanOrEqual(placement.bodyTop)
    expect(placement.bodyTop).toBeGreaterThan(placement.boardBottom)
    expect(placement.actionsTop).toBeGreaterThanOrEqual(placement.bodyTop)
    expect(placement.boardLeft).toBeGreaterThanOrEqual(0)
    expect(placement.boardRight).toBeLessThanOrEqual(placement.viewportWidth)
    expect(placement.boardTop).toBeGreaterThanOrEqual(0)
    expect(placement.boardBottom).toBeLessThanOrEqual(placement.viewportHeight)
  }

  await page.setViewportSize({ width: 390, height: 844 })
  await expect
    .poll(async () => {
      const placement = await trainBoardPlacement(page)
      return Math.abs(placement.boardCenterY - placement.viewportHeight / 2)
    })
    .toBeLessThan(1)
  await playBoardMove(page, 'b1', 'c3')
  await expect(page.getByText('Line complete')).toBeVisible()
})

test('keeps the desktop train board beside the panel', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await openTrain(page)

  const placement = await page.evaluate(() => {
    const board = document.querySelector('.train-layout .board-wrap')
    const panel = document.querySelector('.side-panel')
    if (!board || !panel) throw new Error('Desktop train layout is incomplete')
    const boardBox = board.getBoundingClientRect()
    const panelBox = panel.getBoundingClientRect()
    return {
      boardRight: boardBox.right,
      panelLeft: panelBox.left,
      boardPosition: getComputedStyle(board).position,
    }
  })

  expect(placement.boardPosition).toBe('relative')
  expect(placement.panelLeft).toBeGreaterThanOrEqual(placement.boardRight)
})

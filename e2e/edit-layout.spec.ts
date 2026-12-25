import { expect, type Page } from '@playwright/test'
import { test } from './fixtures'
import { playBoardMove } from './board'

async function openEditor(page: Page) {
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
  await expect(page.locator('.layout.edit-layout')).toBeVisible()
}

async function editorSpacing(page: Page) {
  return page.evaluate(() => {
    const rootFont = Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
    const header = document.querySelector('header')
    const title = document.querySelector('.edit-layout .editable-text-row')
    const board = document.querySelector('.edit-layout .board-wrap')
    const body = document.querySelector('.edit-body')
    const layout = document.querySelector('.layout.edit-layout')
    if (!header || !title || !board || !body || !layout) {
      throw new Error('Editor layout is incomplete')
    }

    return {
      halfRem: rootFont / 2,
      layoutGap: Number.parseFloat(getComputedStyle(layout).gap),
      navToTitle: title.getBoundingClientRect().top - header.getBoundingClientRect().bottom,
      titleToBoard: board.getBoundingClientRect().top - title.getBoundingClientRect().bottom,
      boardToBody: body.getBoundingClientRect().top - board.getBoundingClientRect().bottom,
    }
  })
}

test('uses a half-rem gap in the editor layout and between the nav and title', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openEditor(page)

  await expect
    .poll(async () => {
      const spacing = await editorSpacing(page)
      return Math.abs(spacing.navToTitle - spacing.halfRem)
    })
    .toBeLessThan(0.5)

  const spacing = await editorSpacing(page)
  expect(spacing.layoutGap).toBeCloseTo(spacing.halfRem, 0)
  expect(spacing.navToTitle).toBeCloseTo(spacing.halfRem, 0)
  expect(spacing.titleToBoard).toBeCloseTo(spacing.halfRem, 0)
  expect(spacing.boardToBody).toBeCloseTo(spacing.halfRem, 0)
})

test('sticks editor buttons to the bottom on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openEditor(page)

  const back = page.getByRole('button', { name: 'Back' })
  await expect(back).toBeVisible()

  const placement = await page.evaluate(() => {
    const button = [...document.querySelectorAll('button')].find(
      (item) => item.textContent === 'Back',
    )
    const main = document.querySelector('.mantine-AppShell-main')
    if (!button || !main) throw new Error('Editor actions are missing')
    const buttonBox = button.getBoundingClientRect()
    const mainStyle = getComputedStyle(main)
    return {
      gapBelowButton: document.documentElement.clientHeight - buttonBox.bottom,
      mainPaddingBottom: Number.parseFloat(mainStyle.paddingBottom),
    }
  })

  expect(placement.gapBelowButton).toBeGreaterThanOrEqual(placement.mainPaddingBottom - 1)
  expect(placement.gapBelowButton).toBeLessThan(placement.mainPaddingBottom + 8)
})

test('keeps the editor board fully visible while the page scrolls', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 640 })
  await openEditor(page)

  await expect(page.locator('.edit-layout .board-wrap')).toBeVisible()

  const before = await page.evaluate(() => {
    const boardEl = document.querySelector('.edit-layout .board-wrap')
    if (!boardEl) throw new Error('Editor board is missing')
    const box = boardEl.getBoundingClientRect()
    return { top: box.top, bottom: box.bottom }
  })

  const after = await page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight)
    const body = document.querySelector('.edit-body')
    if (body) body.scrollTop = body.scrollHeight
    const boardEl = document.querySelector('.edit-layout .board-wrap')
    if (!boardEl) throw new Error('Editor board is missing')
    const box = boardEl.getBoundingClientRect()
    return {
      top: box.top,
      bottom: box.bottom,
      clientHeight: document.documentElement.clientHeight,
      scrollY: window.scrollY,
    }
  })

  expect(after.scrollY).toBe(0)
  expect(after.top).toBe(before.top)
  expect(after.bottom).toBe(before.bottom)
  expect(after.top).toBeGreaterThanOrEqual(0)
  expect(after.bottom).toBeLessThanOrEqual(after.clientHeight)
})

test('keeps the Lichess label visible above the editor buttons', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await openEditor(page)
  await playBoardMove(page, 'e7', 'e6')
  await playBoardMove(page, 'b1', 'c3')
  await playBoardMove(page, 'g8', 'f6')
  await expect(page.getByText('Lichess', { exact: true })).toBeVisible()
  await expect(page.locator('.edit-body .mantine-Group-root').first().getByRole('button').first()).toBeVisible()
  await expect(page.locator('.edit-body .mantine-Group-root').nth(1).getByRole('button').first()).toBeVisible()

  const placement = await page.evaluate(() => {
    const layout = document.querySelector('.edit-layout')
    const body = document.querySelector('.edit-body')
    const board = document.querySelector('.edit-layout .board-wrap')
    const label = [...document.querySelectorAll('p')].find((item) => item.textContent === 'Lichess')
    const button = [...document.querySelectorAll('button')].find(
      (item) => item.textContent === 'Back',
    )
    if (!layout || !body || !board || !label || !button) {
      throw new Error('Editor Lichess label is missing')
    }
    const layoutBox = layout.getBoundingClientRect()
    const bodyBox = body.getBoundingClientRect()
    const boardBox = board.getBoundingClientRect()
    const labelBox = label.getBoundingClientRect()
    const buttonBox = button.getBoundingClientRect()
    return {
      bodyScrollTop: body.scrollTop,
      labelTop: labelBox.top,
      labelBottom: labelBox.bottom,
      bodyTop: bodyBox.top,
      bodyBottom: bodyBox.bottom,
      buttonTop: buttonBox.top,
      boardTop: boardBox.top,
      boardBottom: boardBox.bottom,
      boardWidth: boardBox.width,
      boardHeight: boardBox.height,
      layoutWidth: layoutBox.width,
      clientHeight: document.documentElement.clientHeight,
    }
  })

  expect(placement.boardWidth).toBeCloseTo(placement.layoutWidth, 0)
  expect(placement.boardWidth).toBeCloseTo(placement.boardHeight, 0)
  expect(placement.boardTop).toBeGreaterThanOrEqual(0)
  expect(placement.boardBottom).toBeLessThanOrEqual(placement.clientHeight)

  const revealed = await page.evaluate(() => {
    const body = document.querySelector('.edit-body')
    const label = [...document.querySelectorAll('p')].find((item) => item.textContent === 'Lichess')
    const chips = label?.previousElementSibling
    const button = [...document.querySelectorAll('button')].find(
      (item) => item.textContent === 'Back',
    )
    if (!body || !label || !chips || !button) throw new Error('Editor Lichess label is missing')
    label.scrollIntoView({ block: 'nearest' })
    const bodyBox = body.getBoundingClientRect()
    const labelBox = label.getBoundingClientRect()
    const buttonBox = button.getBoundingClientRect()
    const hit = document.elementFromPoint(labelBox.left + 8, labelBox.top + labelBox.height / 2)
    return {
      chipsCollapsed: chips.clientHeight < chips.scrollHeight - 1,
      hitText: hit?.textContent ?? '',
      labelTop: labelBox.top,
      labelBottom: labelBox.bottom,
      bodyTop: bodyBox.top,
      bodyBottom: bodyBox.bottom,
      buttonTop: buttonBox.top,
    }
  })

  expect(revealed.chipsCollapsed).toBe(false)
  expect(revealed.hitText).toBe('Lichess')
  expect(revealed.labelTop).toBeGreaterThanOrEqual(revealed.bodyTop - 1)
  expect(revealed.labelBottom).toBeLessThanOrEqual(revealed.bodyBottom + 1)
  expect(revealed.labelBottom).toBeLessThanOrEqual(revealed.buttonTop)
})

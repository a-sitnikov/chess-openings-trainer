import { expect, type Page } from '@playwright/test'
import { test } from './fixtures'

const LIGHT_SQUARE = 'rgb(240, 217, 181)'
const DARK_SQUARE = 'rgb(181, 136, 99)'

test('aligns mobile board files from a to h in lowercase inverse square colors', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/create')

  const board = page.locator('.board-wrap:not(.mini) .cg-wrap')
  await expect(board).toBeVisible()
  await expect(page.locator('coords.files coord')).toHaveText([
    'a',
    'b',
    'c',
    'd',
    'e',
    'f',
    'g',
    'h',
  ])
  await expect(page.locator('coords.files')).toHaveCSS('text-transform', 'lowercase')

  const boardBox = await board.boundingBox()
  expect(boardBox).not.toBeNull()

  const fileBoxes = await page.locator('coords.files coord').evaluateAll((labels) =>
    labels.map((label) => {
      const box = label.getBoundingClientRect()
      return {
        text: label.textContent,
        right: box.right,
        textAlign: getComputedStyle(label).textAlign,
      }
    }),
  )

  expect(fileBoxes).toHaveLength(8)
  expect(fileBoxes[7]?.text).toBe('h')
  expect(fileBoxes[7]!.right).toBeLessThanOrEqual(boardBox!.x + boardBox!.width + 1)

  for (const [index, file] of fileBoxes.entries()) {
    const squareRight = boardBox!.x + (index + 1) * (boardBox!.width / 8)
    expect(file.textAlign).toBe('right')
    expect(squareRight - file.right).toBeGreaterThanOrEqual(0)
    expect(squareRight - file.right).toBeLessThan(8)
  }

  await expectInverseCoordColors(page)

  await page.getByRole('radio', { name: 'Black' }).click()
  await expect(page.locator('.cg-wrap.orientation-black')).toBeVisible()
  await expect(page.locator('coords.files')).toHaveCSS('text-transform', 'lowercase')
  await expectInverseCoordColors(page)

  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(0)
})

async function expectInverseCoordColors(page: Page) {
  const board = page.locator('.board-wrap:not(.mini) cg-board')
  const boardBox = await board.boundingBox()
  expect(boardBox).not.toBeNull()

  const orientation = (await page.locator('.cg-wrap').evaluate((wrap) =>
    wrap.classList.contains('orientation-black') ? 'black' : 'white',
  )) as 'black' | 'white'

  const labels = await page.locator('coords.files coord, coords.ranks coord').evaluateAll((coords) =>
    coords.map((label) => {
      const range = document.createRange()
      range.selectNodeContents(label)
      const box = range.getBoundingClientRect()
      return {
        text: label.textContent,
        color: getComputedStyle(label).color,
        x: box.left + box.width / 2,
        y: box.top + box.height / 2,
      }
    }),
  )

  expect(labels).toHaveLength(16)
  for (const label of labels) {
    const square = squareColorAt(label.x, label.y, boardBox!, orientation)
    expect(label.color).toBe(square === LIGHT_SQUARE ? DARK_SQUARE : LIGHT_SQUARE)
  }
}

function squareColorAt(
  x: number,
  y: number,
  boardBox: { x: number; y: number; width: number; height: number },
  orientation: 'black' | 'white',
) {
  const col = Math.min(7, Math.max(0, Math.floor(((x - boardBox.x) / boardBox.width) * 8)))
  const row = Math.min(7, Math.max(0, Math.floor(((y - boardBox.y) / boardBox.height) * 8)))
  const file = orientation === 'white' ? col : 7 - col
  const rank = orientation === 'white' ? 7 - row : row
  return (file + rank) % 2 === 0 ? DARK_SQUARE : LIGHT_SQUARE
}

test('keeps rank numbers inside their squares when the board resizes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/create')
  await expect(page.locator('.board-wrap:not(.mini) cg-board')).toBeVisible()

  await expectRanksInsideSquares(page)

  await page.setViewportSize({ width: 720, height: 900 })
  await expectRanksInsideSquares(page)

  await page.setViewportSize({ width: 320, height: 700 })
  await expectRanksInsideSquares(page)

  await page.setViewportSize({ width: 1280, height: 800 })
  await expectRanksInsideSquares(page)
})

async function expectRanksInsideSquares(page: Page) {
  const board = page.locator('.board-wrap:not(.mini) cg-board')
  await expect
    .poll(async () => (await board.boundingBox())?.width ?? 0)
    .toBeGreaterThan(0)

  await expect
    .poll(async () =>
      page.evaluate(() => {
        const boardEl = document.querySelector('.board-wrap:not(.mini) cg-board')
        if (!boardEl) return false
        const boardBox = boardEl.getBoundingClientRect()
        const ranks = [...document.querySelectorAll('coords.ranks coord')]
        if (ranks.length !== 8) return false
        return ranks.every((rank) => {
          const range = document.createRange()
          range.selectNodeContents(rank)
          const box = range.getBoundingClientRect()
          const squareTop = boardBox.y + (8 - Number(rank.textContent)) * (boardBox.height / 8)
          const squareBottom = squareTop + boardBox.height / 8
          return box.top >= squareTop && box.bottom <= squareBottom
        })
      }),
    )
    .toBe(true)

  const boardBox = await board.boundingBox()
  expect(boardBox).not.toBeNull()

  const rankBoxes = await page.locator('coords.ranks coord').evaluateAll((labels) =>
    labels.map((label) => {
      const range = document.createRange()
      range.selectNodeContents(label)
      const box = range.getBoundingClientRect()
      return {
        text: label.textContent,
        top: box.top,
        bottom: box.bottom,
      }
    }),
  )

  expect(rankBoxes.map((rank) => rank.text)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8'])
  for (const rank of rankBoxes) {
    const squareTop = boardBox!.y + (8 - Number(rank.text)) * (boardBox!.height / 8)
    const squareBottom = squareTop + boardBox!.height / 8
    expect(rank.top).toBeGreaterThanOrEqual(squareTop)
    expect(rank.bottom).toBeLessThanOrEqual(squareBottom)
    expect(rank.top - squareTop).toBeLessThan(8)
    expect(rank.bottom).toBeLessThan(squareTop + boardBox!.height / 16)
  }
}

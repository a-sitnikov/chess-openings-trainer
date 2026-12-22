import { expect, test, type Page } from '@playwright/test'

test('aligns mobile board files from a to h in one color', async ({ page }) => {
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

  const boardBox = await board.boundingBox()
  expect(boardBox).not.toBeNull()

  const fileBoxes = await page.locator('coords.files coord').evaluateAll((labels) =>
    labels.map((label) => {
      const box = label.getBoundingClientRect()
      return {
        text: label.textContent,
        right: box.right,
        textAlign: getComputedStyle(label).textAlign,
        color: getComputedStyle(label).color,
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

  expect(new Set(fileBoxes.map((file) => file.color)).size).toBe(1)
  expect(fileBoxes[0]?.color).toBe('rgba(72, 72, 72, 0.8)')
  expect(
    await page.locator('coords.ranks coord').evaluateAll((labels) => {
      return new Set(labels.map((label) => getComputedStyle(label).color)).size
    }),
  ).toBe(1)
  expect(
    await page.locator('coords.ranks coord').first().evaluate((label) => getComputedStyle(label).color),
  ).toBe('rgba(72, 72, 72, 0.8)')

  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(0)
})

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

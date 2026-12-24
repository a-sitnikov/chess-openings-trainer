import { expect, type Page } from '@playwright/test'

type Orientation = 'white' | 'black'

export async function playBoardMove(
  page: Page,
  from: string,
  to: string,
  orientation: Orientation = 'white',
) {
  await clickSquare(page, from, orientation)
  await clickSquare(page, to, orientation)
}

async function clickSquare(page: Page, square: string, orientation: Orientation) {
  const box = await stableBoardBox(page)

  const file = square.charCodeAt(0) - 'a'.charCodeAt(0)
  const rank = Number(square[1]) - 1
  const xIndex = orientation === 'white' ? file : 7 - file
  const yIndex = orientation === 'white' ? 7 - rank : rank
  const x = box.x + (xIndex + 0.5) * (box.width / 8)
  const y = box.y + (yIndex + 0.5) * (box.height / 8)
  await page.mouse.click(x, y)
}

async function stableBoardBox(page: Page) {
  const board = page.locator('.board-wrap:not(.mini) .cg-wrap').first()
  await board.waitFor({ state: 'visible' })
  let last = await board.boundingBox()
  await expect
    .poll(async () => {
      const box = await board.boundingBox()
      const same =
        last != null &&
        box != null &&
        last.x === box.x &&
        last.y === box.y &&
        last.width === box.width &&
        last.height === box.height
      last = box
      return same
    })
    .toBe(true)
  if (!last) throw new Error('Chess board is not visible')
  return last
}

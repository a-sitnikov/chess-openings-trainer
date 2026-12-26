import { expect } from '@playwright/test'
import { test } from './fixtures'

const LIGHT_SQUARE = 'rgb(240, 217, 181)'
const DARK_SQUARE = 'rgb(181, 136, 99)'

test('uses the lichess brown square colors', async ({ page }) => {
  await page.goto('/create')
  const board = page.locator('.board-wrap:not(.mini) cg-board')
  await expect(board).toBeVisible()

  const colors = await page.evaluate(async (dataUrl) => {
    const img = new Image()
    img.src = dataUrl
    await img.decode()

    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas context missing')
    ctx.drawImage(img, 0, 0)

    function squareColor(file: number, rank: number) {
      const x = Math.floor(((file + 0.5) * canvas.width) / 8)
      const y = Math.floor(((7 - rank + 0.5) * canvas.height) / 8)
      const data = ctx.getImageData(x, y, 1, 1).data
      return `rgb(${data[0]}, ${data[1]}, ${data[2]})`
    }

    return {
      light: squareColor(3, 4),
      dark: squareColor(4, 4),
    }
  }, `data:image/png;base64,${(await board.screenshot()).toString('base64')}`)

  expect(colors.light).toBe(LIGHT_SQUARE)
  expect(colors.dark).toBe(DARK_SQUARE)
})

test('disables the mobile tap highlight on the board', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/create')
  const board = page.locator('.board-wrap:not(.mini) cg-board')
  await expect(board).toBeVisible()
  await expect(board).toHaveCSS('-webkit-tap-highlight-color', 'rgba(0, 0, 0, 0)')
})

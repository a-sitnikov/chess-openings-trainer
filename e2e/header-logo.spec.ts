import { expect, test } from '@playwright/test'

test('centers the logo in the header', async ({ page }) => {
  for (const viewport of [
    { width: 1280, height: 800 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport)
    await page.goto('/')

    const header = page.getByRole('banner')
    const logo = page.locator('.nav-logo-mark')
    await expect(logo).toBeVisible()

    const headerBox = await header.boundingBox()
    const logoBox = await logo.boundingBox()
    expect(headerBox).not.toBeNull()
    expect(logoBox).not.toBeNull()

    const headerCenter = headerBox!.y + headerBox!.height / 2
    const logoCenter = logoBox!.y + logoBox!.height / 2
    expect(Math.abs(logoCenter - headerCenter)).toBeLessThan(1)
  }
})

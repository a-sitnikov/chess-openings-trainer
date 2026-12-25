import { expect } from '@playwright/test'
import { test } from './fixtures'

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

test('shows the app name next to the logo', async ({ page }) => {
  for (const viewport of [
    { width: 1280, height: 800 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport)
    await page.goto('/')

    const label = page.locator('.nav-logo-label')
    await expect(label).toHaveText('Chess Openings Trainer')

    const labelBox = await label.boundingBox()
    expect(labelBox).not.toBeNull()
    expect(labelBox!.width).toBeGreaterThan(50)
    expect(labelBox!.height).toBeGreaterThan(10)
  }
})

test('keeps the app name on one line in a narrow header', async ({ page }) => {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 320, height: 568 },
  ]) {
    await page.setViewportSize(viewport)
    await page.goto('/')

    const header = page.getByRole('banner')
    const label = page.locator('.nav-logo-label')
    const settings = header.getByRole('link', { name: 'Open settings' })

    const headerBox = await header.boundingBox()
    const labelBox = await label.boundingBox()
    const settingsBox = await settings.boundingBox()
    expect(headerBox).not.toBeNull()
    expect(labelBox).not.toBeNull()
    expect(settingsBox).not.toBeNull()

    expect(labelBox!.height).toBeLessThan(40)
    expect(labelBox!.y).toBeGreaterThanOrEqual(headerBox!.y)
    expect(labelBox!.y + labelBox!.height).toBeLessThanOrEqual(headerBox!.y + headerBox!.height + 1)
    expect(labelBox!.x + labelBox!.width).toBeLessThanOrEqual(settingsBox!.x)
    expect(await label.evaluate((el) => getComputedStyle(el).textOverflow)).toBe('ellipsis')
  }
})

test('truncates the app name when the header is too narrow', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/')

  const label = page.locator('.nav-logo-label')
  expect(await label.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true)
})

test('uses a smaller title and logo on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')

  const logo = page.locator('.nav-logo-mark')
  const label = page.locator('.nav-logo-label')
  const logoBox = await logo.boundingBox()
  expect(logoBox).not.toBeNull()
  expect(logoBox!.width).toBe(24)
  expect(logoBox!.height).toBe(24)
  expect(await label.evaluate((el) => getComputedStyle(el).fontSize)).toBe('20px')
})

test('keeps the desktop title and logo sizes', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/')

  const logo = page.locator('.nav-logo-mark')
  const label = page.locator('.nav-logo-label')
  const logoBox = await logo.boundingBox()
  expect(logoBox).not.toBeNull()
  expect(logoBox!.width).toBe(32)
  expect(logoBox!.height).toBe(32)
  expect(await label.evaluate((el) => getComputedStyle(el).fontSize)).not.toBe('20px')
})

test('shows the full app name when the header is wide enough', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/')

  const label = page.locator('.nav-logo-label')
  await expect(label).toHaveText('Chess Openings Trainer')
  expect(await label.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(false)
})

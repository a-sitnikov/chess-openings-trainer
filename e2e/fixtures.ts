import { test as base, expect } from '@playwright/test'
import { seedFastEngine } from './engine'

export const test = base.extend<{ engineReady: void }>({
  engineReady: [
    async ({ page }, run) => {
      await seedFastEngine(page)
      await run()
    },
    { auto: true },
  ],
})

export { expect }

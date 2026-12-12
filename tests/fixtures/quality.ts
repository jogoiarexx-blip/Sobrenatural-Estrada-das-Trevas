import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'

export async function changeQuality(page: Page, value: string) {
  await page.locator('#pause').click()
  await page.locator('#pause-settings').click()
  await page.locator('#settings-quality').selectOption(value)
  await page.locator('#settings-dialog [data-close]').click()
  await page.locator('#pause-resume').click()
  await expect(page.locator('#viewport canvas')).toBeFocused()
}

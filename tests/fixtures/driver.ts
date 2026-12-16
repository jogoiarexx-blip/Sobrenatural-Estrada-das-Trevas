import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'

export async function boardHunter(page: Page, hunter: 'jim' | 'sam' | 'bob', seat: string) {
  await page.getByRole('combobox', { name: 'Caçador', exact: true }).selectOption(hunter)
  const canvas = page.locator('#viewport canvas')
  await canvas.focus()
  await expect(canvas).toBeFocused()
  await page.keyboard.down('KeyD')
  try {
    // Stop inside the boarding zone even when the runner polls role locators slowly.
    await page.waitForFunction(() => {
      const action = document.querySelector<HTMLButtonElement>('#vehicle-action')
      return action && !action.disabled && action.textContent === 'Entrar no carro'
    }, undefined, { polling: 'raf', timeout: 12_000 })
  } finally {
    await page.keyboard.up('KeyD')
  }
  await expect(page.getByRole('button', { name: 'Entrar no carro' })).toBeEnabled()
  await page.keyboard.press('KeyF')
  await expect(page.locator('#metrics')).toHaveAttribute('data-seat', seat)
}

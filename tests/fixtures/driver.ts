import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'

export async function boardHunter(page: Page, hunter: 'jim' | 'sam' | 'bob', seat: string) {
  await page.getByRole('combobox', { name: 'Caçador', exact: true }).selectOption(hunter)
  await page.locator('canvas').focus()
  await page.keyboard.down('KeyD')
  try {
    await expect(page.getByRole('button', { name: 'Entrar no carro' })).toBeEnabled()
  } finally {
    await page.keyboard.up('KeyD')
  }
  await page.keyboard.press('KeyF')
  await expect(page.locator('#metrics')).toHaveAttribute('data-seat', seat)
}

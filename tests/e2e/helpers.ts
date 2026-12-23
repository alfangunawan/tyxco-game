import { expect, type Page } from '@playwright/test'

export function collectErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  return errors
}
export const evaluate = <T>(page: Page, code: string) => page.evaluate(code) as Promise<T>

export async function begin(page: Page, name = 'Alfan') {
  await page.goto('/')
  await expect(page.getByLabel('Nama kamu')).toHaveValue('Alfan')
  await page.getByLabel('Nama kamu').fill(name)
  await page.getByRole('button', { name: 'Mulai' }).click({ timeout: 60_000 })
}

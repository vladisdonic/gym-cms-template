import { expect, test } from '@playwright/test'

// Prihlásenie: tlačidlo oka zobrazí heslo a voľba vydrží aj písanie.
// Nič nemení, nepotrebuje prihláseného admina.

test('prihlásenie: Zobraziť heslo prepne pole a vydrží písanie', async ({ page }) => {
  await page.goto('/admin/login')
  // Bez používateľa v DB presmeruje Payload na vytvorenie prvého účtu (ako v smoke.spec.ts).
  // Presmerovanie príde až po načítaní, preto najprv počkáme na jednu z dvoch obrazoviek.
  const toggle = page.getByRole('button', { name: 'Zobraziť heslo' })
  await expect(toggle.or(page.locator('.create-first-user'))).toBeVisible({ timeout: 60_000 })
  test.skip(page.url().includes('create-first-user'), 'DB bez používateľa')
  const password = page.locator('#field-password')
  await password.fill('tajne-heslo')

  await expect(password).toHaveAttribute('type', 'password')
  await toggle.click()
  await expect(password).toHaveAttribute('type', 'text')
  await expect(page.getByRole('button', { name: 'Skryť heslo' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  // Kurzor na koniec (End na macOS vo Firefoxe a WebKite kurzor neposúva)
  await password.focus()
  await password.evaluate((el: HTMLInputElement) =>
    el.setSelectionRange(el.value.length, el.value.length),
  )
  await page.keyboard.type('123')
  await expect(password).toHaveAttribute('type', 'text')
  await expect(password).toHaveValue('tajne-heslo123')

  await page.getByRole('button', { name: 'Skryť heslo' }).click()
  await expect(password).toHaveAttribute('type', 'password')
})

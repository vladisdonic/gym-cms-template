import type { Page } from '@playwright/test'

/**
 * Tab / Shift+Tab naprieč enginmi. WebKit (ako Safari s predvoleným nastavením macOS) presúva
 * focus Tab-om len medzi poľami formulára; odkazy a tlačidlá dosiahne Option+Tab.
 */
export const pressTab = (page: Page, shift = false) => {
  const webkit = page.context().browser()?.browserType().name() === 'webkit'
  return page.keyboard.press(`${shift ? 'Shift+' : ''}${webkit ? 'Alt+' : ''}Tab`)
}

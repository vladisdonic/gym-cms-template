import { defineConfig, devices } from '@playwright/test'

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000'

// Proti `next dev` sa každá route kompiluje pri prvej návšteve; pri predvolenom počte workerov
// (polovica jadier) sa kompilácie zrazia a testy padajú na časový limit. 4 workery
// lokálne a 2 v CI (runner má 4 jadrá) celú sadu zvládnu. Proti produkčnému buildu sa e2e
// nepúšťa: motion/hero testy čítajú `window.__ggMotion` a type-scale `/_styleguide`, ktoré sú
// len v dev.
const WORKERS = Number(process.env.PLAYWRIGHT_WORKERS) || (process.env.CI ? 2 : 4)

const desktop = { width: 1440, height: 900 }

export default defineConfig({
  testDir: './tests',
  testMatch: ['e2e/**/*.spec.ts', 'visual/**/*.spec.ts'],
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // CI runner je pomalší; route sú zahriate (scripts/e2e-warmup.mjs), ale HMR a klientske
  // chunky sa ešte dočítavajú.
  timeout: process.env.CI ? 60_000 : 30_000,
  // Klientska navigácia v `next dev` na runneri dočítava RSC cieľovej stránky dlhšie ako 5 s.
  expect: { timeout: process.env.CI ? 15_000 : 5_000 },
  workers: WORKERS,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: desktop } },
    { name: 'mobile', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } },
    // Celá sada aj vo Firefoxe a WebKite; rozdiely enginov rieši každý test sám.
    { name: 'firefox', use: { ...devices['Desktop Firefox'], viewport: desktop } },
    { name: 'webkit', use: { ...devices['Desktop Safari'], viewport: desktop } },
  ],
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: 'pnpm dev',
        url: baseURL,
        reuseExistingServer: true,
        timeout: 120_000,
        // MCP (tests/e2e/mcp.spec.ts): zapnutý server a upload fotky z lokálneho servera.
        env: { MCP_ENABLED: 'true', MCP_ALLOW_HOSTS: 'localhost' },
      },
})

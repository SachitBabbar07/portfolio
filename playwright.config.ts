import { defineConfig } from '@playwright/test'

// CI installs Playwright's matching headless shell. Local runs default to desktop Chrome.
const chromiumChannel = process.env.PLAYWRIGHT_CHANNEL || (process.env.CI ? undefined : 'chrome')
const browserName =
  process.env.PLAYWRIGHT_BROWSER === 'webkit'
    ? 'webkit'
    : process.env.PLAYWRIGHT_BROWSER === 'firefox'
      ? 'firefox'
      : 'chromium'

export default defineConfig({
  testDir: './tests',
  workers: 2,
  timeout: 30_000,
  use: {
    browserName,
    channel: browserName === 'chromium' ? chromiumChannel : undefined,
    baseURL: 'http://127.0.0.1:4173',
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run preview -- --port 4173 --strictPort',
    port: 4173,
    reuseExistingServer: false,
  },
})

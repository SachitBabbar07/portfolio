import { defineConfig } from '@playwright/test'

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
    channel: browserName === 'chromium' ? process.env.PLAYWRIGHT_CHANNEL || 'chrome' : undefined,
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

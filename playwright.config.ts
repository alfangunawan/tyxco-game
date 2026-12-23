import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 90_000,
  workers: 1,
  use: {
    baseURL: 'http://localhost:5178',
    channel: 'chrome',
    viewport: { width: 1280, height: 720 },
    launchOptions: { args: ['--use-angle=metal', '--enable-gpu'] },
  },
  webServer: { command: 'npm run dev', url: 'http://localhost:5178', reuseExistingServer: true },
})

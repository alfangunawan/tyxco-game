import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 90_000,
  // Dua game sekaligus masih ringan bagi laptop; pengukuran fps memakai tools/bench.ts secara terpisah.
  workers: 2,
  fullyParallel: true,
  use: {
    baseURL: 'http://localhost:5178',
    channel: 'chrome',
    viewport: { width: 1280, height: 720 },
    launchOptions: { args: ['--use-angle=metal', '--enable-gpu'] },
  },
  webServer: { command: 'npm run dev', url: 'http://localhost:5178', reuseExistingServer: true },
})

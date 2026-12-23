import { defineConfig } from '@playwright/test'

/** Port lain dipakai saat tes berjalan dari salinan commit, di samping server yang sedang disunting. */
const port = Number(process.env.PORT ?? 5178), url = `http://localhost:${port}`

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 90_000,
  // Dua game sekaligus masih ringan bagi laptop; pengukuran fps memakai tools/bench.ts secara terpisah.
  workers: 2,
  fullyParallel: true,
  use: {
    baseURL: url,
    channel: 'chrome',
    viewport: { width: 1280, height: 720 },
    launchOptions: { args: ['--use-angle=metal', '--enable-gpu'] },
  },
  webServer: { command: `npm run dev -- --port ${port}`, url, reuseExistingServer: true },
})

import { chromium } from 'playwright'

// Pakai: node tools/bench.ts [rendah|sedang|tinggi]. Server dev harus sudah jalan.
const quality = process.argv[2] ?? 'sedang'
const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--window-size=1920,1200'] })
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
await page.goto(`http://localhost:5178/?bench=1&grafis=${quality}`)
await page.waitForFunction(() => '__bench' in window, null, { timeout: 180_000 })
const result = await page.evaluate(() => (window as unknown as { __bench: { avgFps: number; low1Fps: number } }).__bench)
console.log(`${quality}: rata-rata ${result.avgFps.toFixed(1)} fps, 1% terendah ${result.low1Fps.toFixed(1)} fps`)
await browser.close()

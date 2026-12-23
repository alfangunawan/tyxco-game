import { chromium } from 'playwright'
import type { BenchResult } from '../src/bench.ts'

// Pakai: node tools/bench.ts [rendah|sedang|tinggi] [titik] [lepas]. Server dev harus sudah jalan.
// `lepas` mematikan pembatas laju gambar: Chrome mengunci 30 fps saat baterai di bawah 20% tanpa pengisi daya.
const quality = process.argv[2] ?? 'sedang'
const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--window-size=1920,1200', ...(process.argv[4] === 'lepas' ? ['--disable-frame-rate-limit', '--disable-gpu-vsync'] : [])] })
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
await page.goto(`http://localhost:5178/?bench=${process.argv[3] ?? 1}&grafis=${quality}`)
await page.waitForFunction(() => '__bench' in window, null, { timeout: 180_000 })
const result = await page.evaluate(() => (window as unknown as { __bench: BenchResult }).__bench)
console.log(`${quality}: rata-rata ${result.avgFps.toFixed(1)} fps, 1% terendah ${result.low1Fps.toFixed(1)} fps`)
for (const s of result.spots) console.log(`  ${s.name}: ${s.avgFps.toFixed(1)} / ${s.low1Fps.toFixed(1)}`)
await browser.close()

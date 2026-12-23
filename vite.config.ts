import { defineConfig } from 'vitest/config'

export default defineConfig({
  server: { port: 5178, strictPort: true },
  build: { target: 'es2023', chunkSizeWarningLimit: 4000 },
  test: { globals: true, include: ['tests/*.test.ts'] },
})

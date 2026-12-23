import * as THREE from 'three'
import { loadPbr } from '../src/core/assets.ts'

test('tekstur gagal dimuat: coba sekali lagi, lalu warna pengganti', async () => {
  const load = vi.spyOn(THREE.TextureLoader.prototype, 'loadAsync').mockRejectedValue(new Error('x'))
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const m = await loadPbr('hilang', 4, 0x808080)
  expect(m.color.getHex()).toBe(0x808080)
  expect(m.map).toBeNull()
  expect(load.mock.calls.filter((c) => String(c[0]).includes('diff'))).toHaveLength(2)
  expect(warn).toHaveBeenCalled()
  vi.restoreAllMocks()
})

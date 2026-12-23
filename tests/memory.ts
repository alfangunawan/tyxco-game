export { memoryStorage } from '../src/core/storage.ts'
export function throwingStorage(): Storage {
  const no = () => { throw new DOMException('penuh', 'QuotaExceededError') }
  return { length: 0, key: no, getItem: no, setItem: no, removeItem: no, clear: no }
}

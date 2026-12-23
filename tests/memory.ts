export function memoryStorage(data: Record<string, string> = {}): Storage {
  const items = new Map(Object.entries(data))
  return {
    get length() { return items.size },
    key: (i) => [...items.keys()][i] ?? null, getItem: (k) => items.get(k) ?? null,
    setItem: (k, v) => void items.set(k, v), removeItem: (k) => void items.delete(k), clear: () => items.clear(),
  }
}
export function throwingStorage(): Storage {
  const no = () => { throw new DOMException('penuh', 'QuotaExceededError') }
  return { length: 0, key: no, getItem: no, setItem: no, removeItem: no, clear: no }
}

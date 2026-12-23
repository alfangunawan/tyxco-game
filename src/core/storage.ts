export function memoryStorage(data: Record<string, string> = {}): Storage {
  const items = new Map(Object.entries(data))
  return {
    get length() { return items.size },
    key: (i) => [...items.keys()][i] ?? null, getItem: (k) => items.get(k) ?? null,
    setItem: (k, v) => void items.set(k, v), removeItem: (k) => void items.delete(k), clear: () => items.clear(),
  }
}

let chosen: Storage | null = null
/** localStorage, atau ingatan sementara bila browser melarangnya. */
export function browserStorage(): Storage {
  if (chosen) return chosen
  try {
    localStorage.getItem('')
    chosen = localStorage
  } catch { chosen = memoryStorage() }
  return chosen
}

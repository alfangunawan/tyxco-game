import type { Jalur, Volume } from '../core/volume.ts'
import type { Latar } from './ambience.ts'

export type Lagu = 'santai' | 'malam' | 'wisuda' | 'kredit'
export type Efek = 'klik' | 'pesan' | 'jepret' | 'sorak' | 'berhasil' | `keras${number}` | `rumput${number}`
export type Putaran = Latar | 'langsam' | 'gas'
/** Musik mengecil menjadi segini selama ada yang bicara. */
const DUCK = 0.4
/** Berkas ucapan yang tetap disimpan di ingatan. */
const KEPT = 24

export type Mixer = ReturnType<typeof createMixer>

/** Semua suara game. Tanpa AudioContext atau tanpa berkasnya, setiap perintah tidak melakukan apa pun. */
export function createMixer(volume: Volume) {
  let ctx: AudioContext | null = null, paused = false
  const levels = { ...volume }
  const bus = {} as Record<Jalur, GainNode>
  let duck: GainNode
  const files = new Map<string, Promise<AudioBuffer | null>>()
  const spoken: string[] = []
  const loops = new Map<Putaran, { gain: GainNode; source: AudioBufferSourceNode | null; level: number }>()
  let song: { name: Lagu; gain: GainNode; source: AudioBufferSourceNode } | null = null, wanted: Lagu | null = null
  let speech: { id: string; source: AudioBufferSourceNode; gain: GainNode } | null = null, asked: string | null = null
  /** Berapa ucapan yang sedang berbunyi; dipakai tes. */
  let voices = 0

  /** Kuadrat, karena telinga mendengar keras secara tidak lurus. */
  const loud = (j: Jalur) => (levels[j] / 100) ** 2
  const ease = (p: AudioParam, value: number, seconds: number) => p.setTargetAtTime(value, ctx!.currentTime, seconds)
  const load = (path: string) => {
    if (!files.has(path)) files.set(path, (async () => {
      try {
        const res = await fetch(`/assets/${path}`)
        // Server dev menjawab berkas yang tidak ada dengan halaman HTML.
        if (!res.ok || res.headers.get('content-type')?.includes('html')) return null
        return await ctx!.decodeAudioData(await res.arrayBuffer())
      } catch { return null }
    })())
    return files.get(path)!
  }
  const play = (buffer: AudioBuffer, to: AudioNode, { loop = false, gain = 1, rate = 1 } = {}) => {
    const source = ctx!.createBufferSource(), level = ctx!.createGain()
    source.buffer = buffer
    source.loop = loop
    source.playbackRate.value = rate
    level.gain.value = gain
    source.connect(level).connect(to)
    source.start()
    return { source, gain: level }
  }
  const fade = (sound: { source: AudioBufferSourceNode; gain: GainNode }, seconds: number) => {
    ease(sound.gain.gain, 0, seconds / 3)
    sound.source.stop(ctx!.currentTime + seconds)
  }
  const hush = () => {
    if (speech) fade(speech, 0.05)
    speech = null
    if (ctx) ease(duck.gain, 1, 0.3)
  }

  return {
    /** Dipanggil dari ketukan pemain; browser menolak suara sebelum itu. */
    start() {
      if (ctx) return
      try {
        ctx = new AudioContext()
        duck = ctx.createGain()
        duck.connect(ctx.destination)
        for (const j of ['musik', 'suara', 'efek'] as const) {
          bus[j] = ctx.createGain()
          bus[j].gain.value = loud(j)
          bus[j].connect(j === 'musik' ? duck : ctx.destination)
        }
        if (paused) void ctx.suspend()
      } catch { ctx = null }
    },
    volume(v: Volume) {
      Object.assign(levels, v)
      if (ctx) for (const j of ['musik', 'suara', 'efek'] as const) ease(bus[j].gain, loud(j), 0.03)
    },
    pause(on: boolean) {
      if (paused === on) return
      paused = on
      void (on ? ctx?.suspend() : ctx?.resume())
    },
    /** Memutar lagu dari awal; null memudarkannya. */
    music(name: Lagu | null, loop = false) {
      if (!ctx || wanted === name) return
      wanted = name
      if (song) fade(song, 2.5)
      song = null
      if (!name) return
      void load(`musik/${name}.ogg`).then((buffer) => {
        if (!buffer || wanted !== name) return
        const now = { name, ...play(buffer, bus.musik, { loop, gain: 0 }) }
        song = now
        ease(now.gain.gain, 1, 0.5)
        now.source.onended = () => {
          // Gelombang satu lagu puluhan MB, jadi tidak disimpan setelah selesai.
          files.delete(`musik/${name}.ogg`)
          if (song === now) song = wanted = null
        }
      })
    },
    once(name: Efek, gain = 1, rate = 1) {
      if (!ctx || paused) return
      void load(`bunyi/${name}.ogg`).then((buffer) => { if (buffer && !paused) play(buffer, bus.efek, { gain, rate }) })
    },
    /** Menyetel suara berulang; yang tidak disebut tetap seperti semula. */
    loop(now: Partial<Record<Putaran, number>>, rates: Partial<Record<Putaran, number>> = {}) {
      if (!ctx) return
      for (const [name, level] of Object.entries(now) as [Putaran, number][]) {
        let it = loops.get(name)
        if (!it) {
          if (level < 0.01) continue
          const gain = ctx.createGain()
          gain.gain.value = 0
          gain.connect(bus.efek)
          it = { gain, source: null, level: 0 }
          loops.set(name, it)
          const made = it
          void load(`bunyi/${name}.ogg`).then((buffer) => { if (buffer) made.source = play(buffer, gain, { loop: true }).source })
        }
        if (Math.abs(it.level - level) > 0.004) { it.level = level; ease(it.gain.gain, level, name === 'langsam' || name === 'gas' ? 0.08 : 0.5) }
        const rate = rates[name]
        if (rate && it.source) ease(it.source.playbackRate, rate, 0.08)
      }
    },
    /** Memutar satu ucapan, menggantikan yang sedang berbunyi; null mendiamkan. */
    speak(id: string | null) {
      asked = id
      hush()
      if (!ctx || !id) return
      const path = `suara/${id}.mp3`
      void load(path).then((buffer) => {
        if (!buffer || asked !== id) return
        const now = { id, ...play(buffer, bus.suara) }
        speech = now
        voices++
        ease(duck.gain, DUCK, 0.1)
        now.source.onended = () => { voices--; if (speech === now) hush() }
      })
    },
    /** Memuat ucapan berikutnya lebih dulu, dan melepas yang sudah lama lewat. */
    ready(ids: string[]) {
      if (!ctx) return
      for (const id of ids) {
        if (spoken.includes(id)) continue
        spoken.push(id)
        void load(`suara/${id}.mp3`)
        if (spoken.length > KEPT) files.delete(`suara/${spoken.shift()}.mp3`)
      }
    },
    get state() {
      return { jalan: ctx?.state ?? null, lagu: song?.name ?? null, ucapan: speech?.id ?? null, suara: voices, latar: Object.fromEntries([...loops].map(([k, v]) => [k, v.level])), volume: { ...levels } }
    },
  }
}

const SAMPLE: Record<Exclude<Jalur, 'suara'>, string> = { musik: 'musik/santai.ogg', efek: 'bunyi/sorak.ogg' }
/** Contoh di menu jeda memakai AudioContext sendiri, karena suara permainannya sedang berhenti. */
export function createSampler() {
  let ctx: AudioContext | null = null, turn = 0, now: { path: string; gain: GainNode; source: AudioBufferSourceNode } | null = null
  const kept = new Map<string, AudioBuffer>()
  const stop = () => { turn++; now?.source.stop(); now = null }
  return {
    stop,
    /** Selama contoh yang sama masih berbunyi, hanya kerasnya yang berubah. */
    async play(jalur: Jalur, level: number, voice: string | null) {
      const path = jalur === 'suara' ? voice && `suara/${voice}.mp3` : SAMPLE[jalur], loud = (level / 100) ** 2
      if (!path) return
      if (now?.path === path) { now.gain.gain.value = loud; return }
      stop()
      const mine = turn
      try {
        ctx ??= new AudioContext()
        if (!kept.has(path)) kept.set(path, await ctx.decodeAudioData(await (await fetch(`/assets/${path}`)).arrayBuffer()))
        if (mine !== turn) return
        const source = ctx.createBufferSource(), gain = ctx.createGain(), it = { path, gain, source }
        source.buffer = kept.get(path)!
        gain.gain.value = loud
        source.connect(gain).connect(ctx.destination)
        source.start(0, 0, 3)
        source.onended = () => { if (now === it) now = null }
        now = it
      } catch { /* Tidak ada suara: penggesernya tetap tersimpan. */ }
    },
  }
}

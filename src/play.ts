import * as THREE from 'three'
import { latar } from './audio/ambience.ts'
import { createMixer, createSampler } from './audio/mixer.ts'
import { createMotion } from './audio/motion.ts'
import { createVoice } from './audio/voice.ts'
import { browserStorage, storageLasts } from './core/storage.ts'
import { savedVolume, saveVolume } from './core/volume.ts'
import { BANGKU, DOORS } from './map/places.ts'
import { createRouter, routeLength } from './map/route.ts'
import type { P2 } from './map/types.ts'
import { FollowCamera } from './player/camera.ts'
import { Cast } from './player/cast.ts'
import { loadCharacter } from './player/character.ts'
import { Collider } from './player/collision.ts'
import { Input } from './player/input.ts'
import { nearestRoadPoint, RADIUS, step, turnToward, WALK_SPEED } from './player/movement.ts'
import { dismount, MAX_SPEED, ride } from './player/riding.ts'
import { ANGKUT, BERKAS, createAntar, KELAS } from './play/antar.ts'
import { createKuis, LOMBA, UJIAN } from './play/kuis.ts'
import { createBarisan } from './play/barisan.ts'
import { createPanggung } from './play/panggung.ts'
import { createToss, kenangan, kredit } from './play/ending.ts'
import type { GameContext, MiniGame, TalkOptions } from './play/minigame.ts'
import { ARRIVED, createPlaces, DOOR_HINT, START, type RoomId } from './play/places.ts'
import { change, distance, hold, idle, insist, mode, paused, type Area, type Session, type World } from './play/session.ts'
import { createStaging } from './play/staging.ts'
import { createSusun, PRAKTIKUM, SKRIPSI } from './play/susun.ts'
import { exposeForTests } from './play/testing.ts'
import { CHAPTERS } from './story/chapters.ts'
import { Dialogue, type Script } from './story/dialogue.ts'
import { menu as mealAt, type ShopId } from './story/makan.ts'
import { addPhoto, fresh, photos, store } from './story/save.ts'
import { showCredits, showMemories } from './ui/ending.ts'
import { MEAL_PRICE, type Effect } from './story/status.ts'
import { FRIENDS, labelOf, LECTURERS, motorOpen, Story, type CastId, type GameId, type PlaceId, type Step } from './story/story.ts'
import { PhoneScreen } from './ui/hp.ts'
import { PauseMenu } from './ui/menu.ts'
import { Minimap } from './ui/minimap.ts'

export { START }
const MOUNT_DISTANCE = 2
/** Turun hanya boleh saat hampir berhenti (m/s). */
const DISMOUNT_SPEED = 1
const WAVE_DISTANCE = 14
/** Jarak lari yang menghabiskan satu energi (m). */
const METERS_PER_ENERGY = 50
/** Jeda antara dua obrolan di meja yang sama (ms). */
const PAUSE = 900
/** Kamera potret, dalam meter: geser barisan, jarak kamera, geser kamera, titik pandang, tinggi pandang, tinggi kamera, dan jarak barisan dari titiknya. */
const FRONT = { shift: 0, back: 3.3, from: 0.3, aim: 0, up: 1.2, eye: 1.5, ahead: 0 }
/** Di depan pintu warung, dengan papan namanya. */
const SHOP = { ...FRONT, up: 1.5, ahead: 1.6 }
/** Papan nama Tanjakan ada di kiri atas pintu, jadi kameranya mundur dan menoleh ke sana. */
const BOARD = { ...SHOP, shift: 0.3, back: 4.6, from: 1.6, aim: -1, up: 1.95 }
/** Di depan bangku danau; kamera agak tinggi supaya airnya terlihat di antara mereka. */
const SHORE = { ...FRONT, back: 3.4, eye: 1.9, ahead: 1 }
const FRAMES: Partial<Record<PlaceId, typeof FRONT>> = { warteg: SHOP, tanjakan: BOARD, bangku: SHORE }
/** Kamera agak mundur dan tinggi: topi yang dilempar masih masuk gambar, dan danau terlihat di belakang mereka. */
const THROW = { ...FRONT, back: 3.9, from: 0.4, up: 1.95, eye: 2.6, ahead: -5 }
/** Arah hadap di potret supaya latarnya di belakang; bawaannya selatan. */
const FACING: Partial<Record<PlaceId, number>> = { sc: -Math.PI / 2, nanas: Math.PI / 2, bangku: BANGKU.heading + Math.PI }
const STILL = { x: 0, z: 0, run: false }

export interface Play {
  update(dt: number): void
  /** Aset yang tidak dibutuhkan di detik pertama. */
  loadRest(): Promise<void>
}

export async function createPlay(world: World): Promise<Play> {
  const { map, view, canvas, ui, hud, startScreen, quality, motor, shops, ground, buildings, water, obstacles, setTime } = world
  const { scene, camera } = view
  const outside: Area = { walls: new Collider(obstacles, [], water), view: buildings, floor: ground, room: null }
  const player = await loadCharacter('pemain')
  const parked = outside.walls.nearestFree(nearestRoadPoint([START[0] + 4, START[1] + 3], map.roads), 0.6)
  const g: Session = {
    world, outside, rideWalls: new Collider([...obstacles, ...shops.map((s) => s.doorway)], [], water),
    input: new Input(window), follow: new FollowCamera(camera, canvas), minimap: new Minimap(ui, map), player, cast: new Cast(world.add),
    menu: null as unknown as PauseMenu, story: new Story(CHAPTERS, fresh('')), name: '', playing: false, busy: 0, away: false,
    here: outside, room: null, mover: { pos: outside.walls.nearestFree(START, RADIUS), heading: Math.PI, speed: 0 },
    seat: null, seatAt: null, focus: null, shot: null,
    bike: { pos: parked, heading: Math.PI * 0.6, speed: 0, lean: 0, steer: 0 }, riding: false,
    talk: null, meal: null, active: null, route: createRouter(map), retry: null, rush: 1,
  }
  const { input, follow, minimap, cast } = g
  const places = createPlaces(g), staging = createStaging(g, places)
  const { put, placeAt, roomOf, shopOf } = places, { members, stage } = staging
  const volume = savedVolume(), mixer = createMixer(volume), sampler = createSampler(), voice = createVoice(mixer), motion = createMotion(mixer)
  motor.update(g.bike, 0)
  world.add(player.object)
  world.add(motor.object)
  cast.floor = (p) => g.here.floor.height(p)

  let menuShownAt = 0, ran = 0, afterTalk = () => {}
  /** Topi toga yang sedang terbang. */
  let toss: ReturnType<typeof createToss> | null = null, landed = () => {}, highest = 0, hideMotor = false
  /** Potret terakhir, juga bila browser menolak menyimpannya. */
  let latest: Record<number, string> = {}
  /** Menutup potret, putaran kenangan, atau kredit yang sedang ditampilkan. */
  let closePhoto: (() => void) | null = null
  const phone = new PhoneScreen(ui)
  let onPhone = false
  /** Nama kontak di layar HP. */
  let contact: string | undefined
  const unlocked = () => !g.story.chapter || motorOpen(g.story.chapter.semester)
  let told = false
  /** Memberi tahu sekali saja bila browser menolak menyimpan. */
  const kept = (ok: boolean) => { if (!ok && !told) { told = true; hud.notify('Progres tidak bisa disimpan di browser ini.') } }
  const save = () => kept(store(g.story.toSave(), browserStorage()) && storageLasts())
  // Browser boleh menolak mengunci kursor, misalnya sesaat setelah Esc; `askClick` lalu meminta klik.
  const lock = () => { Promise.resolve(canvas.requestPointerLock()).catch(() => {}) }

  g.menu = new PauseMenu(ui, quality, volume, () => {
    const { here, riding } = g, from = riding ? g.bike.pos : g.mover.pos
    const pos = here.room ? here.room.spawn.pos : (riding ? g.rideWalls : here.walls).nearestFree(nearestRoadPoint(from, map.roads), riding ? 0.55 : RADIUS)
    if (riding) g.bike = { ...g.bike, pos, speed: 0 }
    g.mover = { ...g.mover, pos, speed: 0 }
  })

  /** Motor ikut ke tempat baru, terparkir di jalan terdekat, bila tertinggal jauh. */
  const bringMotor = (always = false) => {
    const [x, z] = g.room ? DOORS[g.room] : g.mover.pos
    if (!unlocked() || (!always && distance(g.bike.pos, [x, z]) < 40)) return
    const spot = nearestRoadPoint([x + 5, z + 4], map.roads), ahead = nearestRoadPoint([x + 12, z + 9], map.roads)
    const heading = distance(spot, ahead) > 1 ? Math.atan2(ahead[0] - spot[0], ahead[1] - spot[1]) : Math.PI * 0.6
    g.bike = { pos: g.rideWalls.nearestFree(spot, 0.6), heading, speed: 0, lean: 0, steer: 0 }
    motor.update(g.bike, 0)
    motor.object.position.y = ground.height(g.bike.pos)
  }
  /** Teman berjalan duluan bila langkah berikutnya pergi bareng. */
  const setOff = () => { const s = g.story.step; if (s?.kind === 'pergi' && s.ride && !g.room) staging.parade() }
  /** Berganti pakaian hanya di balik layar gelap. */
  const dress = () => { const on = !!g.story.mission?.toga; player.toga(on); cast.toga(on)
    // Kuncir pindah ke kanan di panggung.
    const side = g.story.memory.julukan ? 'kanan' : 'kiri'
    for (const wear of [player.tassel, ...FRIENDS.map((id) => (s: typeof side) => cast.tassel(id, s))]) wear(side)
  }
  const settleIn = () => { dress(); bringMotor(); stage(true); setOff() }
  const travel = (work: () => Promise<void> | void) => { let moved = false; return change(g, async () => { if (g.riding) getOff(); if (!moved) await work(); moved = true; await cast.load([...FRIENDS, ...g.story.people]); settleIn(); await world.prepare() }) }
  const enter = (id: RoomId) => travel(() => places.arrive(id))

  // --- Percakapan ---

  const converse = (script: Script, done: () => void, { memory = g.story.memory, remember = (k, v) => g.story.remember(k, v), phone: chat = false, contact: from }: TalkOptions = {}) => {
    onPhone = chat
    contact = from
    g.talk = new Dialogue(script, 'mulai', { nama: g.name }, { relasi: g.story.status.relasi, memory })
    g.talk.onEffect = (e) => g.story.apply(e)
    g.talk.onRemember = remember
    afterTalk = done
    document.exitPointerLock()
    refresh()
  }
  const refresh = () => {
    const line = g.talk?.current ?? null
    if (onPhone) phone.show(line, contact)
    else hud.showLine(line)
    if (line && !onPhone) { voice.say(g.talk!.raw!, g.name); voice.ahead(g.talk!, g.name) } else voice.stop()
    if (line && !line.self && onPhone) mixer.once('pesan', 0.5)
    if (line?.cheer) mixer.once('sorak', 0.5)
    const speaker = line && !line.self ? [...FRIENDS, ...LECTURERS, 'rektor' as const].find((id) => line.who.toLowerCase().split(' ').at(-1) === id) ?? null : null
    cast.speaker = speaker
    const others = members().filter((id) => id !== speaker)
    cast.mood = new Map(line?.laugh ? others.map((id) => [id, 'laugh']) : line?.cheer ? others.map((id, i) => [id, !g.room && i % 2 ? 'cheer' : 'clap']) : [])
    if (g.room === 'aula' && g.seat) { if (line) staging.watch(!line.self && (!speaker || speaker === 'rektor')); else g.shot = null }
    player.gesture(line?.self ? 'talk' : line?.laugh ? 'laugh' : null)
    if (!g.talk || line) return
    g.talk = null
    afterTalk()
    // Obrolan berikutnya di meja yang sama segera menyusul, jadi kursor tidak dikunci dulu.
    if (!g.talk && !g.active?.modal && !(g.seat && g.story.step?.kind === 'ngobrol')) lock()
  }
  const advance = () => { if (!g.menu.open) { g.talk?.advance(); refresh() } }
  const choose = (i: number) => { if (!g.talk || g.menu.open) return
    const picked = g.talk.current?.choices?.[i]
    if (picked) mixer.once('klik', 0.4)
    if (onPhone && picked) phone.reply(picked.text)
    g.talk.choose(i)
    refresh()
  }
  const startTalk = () => {
    const s = g.story.step
    if (s?.kind !== 'ngobrol') return
    staging.join(s.at)
    converse(s.script, () => {
      if (!g.seat) { g.focus = null; follow.reach = 3.2 }
      next()
    })
  }
  const openChat = () => {
    const s = g.story.step
    if (s?.kind === 'pesan') converse(s.script, () => next(), { phone: true, contact: s.dari })
  }
  /** Makan kapan saja di luar adegan cerita. */
  const haveMeal = async (at: ShopId) => {
    const { story } = g, dompet = story.status.uang < MEAL_PRICE ? 'kosong' : 'ada'
    const { with: friends, script } = mealAt(story.semesters + 1, at)
    await change(g, () => { g.meal = { who: null, at, with: friends, script }; stage(true); staging.join(at) })
    converse(script, () => void change(g, () => { const pos = places.beside(); g.meal = null; put(pos, g.mover.heading); stage(true) }), { memory: { ...story.memory, dompet } })
  }

  // --- Mini-game ---

  const context: GameContext = {
    g, places, mixer, voice, converse, advance, change: travel, parkMotor: () => bringMotor(true),
    done({ effect, remember }) {
      g.active = null
      for (const [key, value] of Object.entries(remember)) g.story.remember(key, value)
      next(effect)
    },
  }
  const barisan = createBarisan(context), praktikum = createSusun(context, PRAKTIKUM), argumen = createSusun(context, SKRIPSI), angkut = createAntar(context, ANGKUT), kelas = createAntar(context, KELAS), presentasi = createKuis(context, LOMBA), sidang = createKuis(context, UJIAN), berkas = createAntar(context, BERKAS), panggung = createPanggung(context)
  const games: Record<GameId, MiniGame> = { barisan, praktikum, angkut, kelas, presentasi, berkas, argumen, sidang, panggung }
  const everyGame = Object.values(games)
  const stopGames = () => { for (const game of everyGame) game.stop() }

  // --- Jalannya cerita ---

  /** Menyelesaikan langkah sekarang dan memulai berikutnya. */
  const next = (result?: Effect) => {
    const { chapter } = g.story
    g.story.finish(result)
    if (g.story.chapter !== chapter) void openChapter()
    else void begin()
  }
  const begin = async () => {
    const s = g.story.step
    // Tetap duduk bila langkah berikutnya di kursi yang sama; `pindah` dan `potret` membangunkan di balik layar gelap.
    const stays = s?.kind === 'pindah' || s?.kind === 'potret' || (s?.kind === 'main' && (games[s.game].modal || s.game === 'panggung')) || (s?.kind === 'ngobrol' && s.at === g.seatAt)
    if (g.seat && !stays) put(places.beside(), g.mover.heading)
    if (s?.kind === 'main') g.active = games[s.game]
    stage(false)
    setOff()
    // Obrolan di meja yang sama, atau di ruang sidang, mulai sendiri.
    if (s?.kind === 'ngobrol' && (s.langsung || g.seat || (g.room === 'sidang' && s.at === 'sidang'))) {
      await hold(g, () => new Promise((done) => setTimeout(done, PAUSE)))
      startTalk()
    }
    else if (s?.kind === 'pindah') {
      // Cerita maju selagi gelap, supaya orang di adegan berikutnya sudah berdiri di tempatnya saat layar terbuka.
      const { chapter } = g.story
      await travel(async () => { await setTime(s.time, 0); await places.arrive(s.to); stopGames(); g.story.finish() })
      await (g.story.chapter === chapter ? begin() : openChapter())
    } else if (s?.kind === 'main') await games[s.game].start()
    else if (s?.kind === 'potret') await portrait(s)
    else if (s?.kind === 'kenangan') {
      const slides = kenangan({ ...photos(browserStorage()), ...latest }, CHAPTERS)
      if (slides.length) { mixer.music('wisuda'); await closing((done) => showMemories(ui, slides, done)) }
      next()
    } else if (s?.kind === 'kredit') {
      mixer.music('kredit')
      await closing((done) => showCredits(ui, kredit(g.name, g.story.memory.julukan), done))
      next()
    }
  }
  /** Kartu bab menutupi layar selama teman dan ruangan dimuat. */
  const openChapter = async () => {
    const { mission, chapter } = g.story
    await hold(g, () => hud.chapterCard(
      chapter?.title ?? 'Kampusnya masih di sini',
      chapter ? labelOf(chapter) : 'Mampir kapan saja. Motormu siap dipakai.',
      insist(g, async () => {
        await cast.load([...FRIENDS, ...g.story.people])
        // Aula penuh orang butuh beberapa detik, jadi disiapkan di balik kartu bab.
        if (chapter?.missions.some((m) => m.steps.some((s) => 'at' in s && s.at === 'aula'))) await places.loadRoom('aula')
        stopGames()
        if (g.riding) getOff()
        if (mission) { await setTime(mission.time, 0); await places.arrive(g.story.place!) }
        else if (g.room) await places.arrive('danau')
        settleIn()
        await world.prepare()
      })))
    lock()
    await begin()
  }

  /** Layar penutup yang selesai sendiri atau dilewati dengan E. */
  const closing = (show: (done: () => void) => () => void) => hold(g, async () => {
    document.exitPointerLock()
    await new Promise<void>((done) => { closePhoto = show(done) })
    closePhoto = null
  })
  /** Berjajar menghadap kamera, lalu dipotret. Di warung, di depan papan namanya. */
  const portrait = ({ at: place, time = world.time(), sorak, lempar }: Extract<Step, { kind: 'potret' }>) => hold(g, async () => {
    const line = [...FRIENDS], shop = shopOf(place)
    await insist(g, () => hud.dark(async () => {
      if (g.riding) getOff()
      if (time !== world.time()) await setTime(time, 0)
      if (g.room !== roomOf(place)) await places.arrive(place)
      const facing = shop ? Math.atan2(shop.door[0] - shop.inside[0], shop.door[1] - shop.inside[1]) : FACING[place] ?? 0
      const [fx, fz] = [Math.sin(facing), Math.cos(facing)], [cx, cz] = placeAt(place), { shift, back, from, aim, up, eye: tall, ahead } = lempar ? THROW : FRAMES[place] ?? FRONT
      /** Titik `side` meter ke kanan dan `out` meter ke arah kamera. */
      const at = (side: number, out: number): P2 => [cx + fz * (side + shift) + fx * (out + ahead), cz - fx * (side + shift) + fz * (out + ahead)]
      line.forEach((id, i) => { const p = at((i < 3 ? i - 3 : i - 2) * 0.68, (i % 2) * 0.12); cast.place(id, p, facing, 'berdiri', ground.height(p)) })
      put(at(0, 0), facing)
      // Motor yang parkir di dekat danau tidak menghalangi foto wisuda.
      hideMotor = !!lempar
      cast.mood = new Map(lempar ? FRIENDS.map((id) => [id, 'laugh']) : sorak ? FRIENDS.map((id, i) => [id, i % 2 ? 'laugh' : 'cheer']) : [['danis', 'laugh'], ['ario', 'laugh']])
      const eye = at(from, back), look = at(aim, 0)
      g.shot = { eye: new THREE.Vector3(eye[0], tall, eye[1]), look: new THREE.Vector3(look[0], up, look[1]) }
    }))
    await new Promise((done) => setTimeout(done, 900))
    const caps = lempar ? [player.cap, ...FRIENDS.map((id) => cast.cap(id))].filter((c) => c !== null) : []
    if (caps.length) {
      mixer.once('sorak')
      await new Promise<void>((done) => { landed = done; toss = createToss(scene, caps) })
    }
    mixer.once('jepret')
    const jpeg = world.snapshot(), label = labelOf(g.story.chapter!).toLowerCase()
    highest = Math.min(...caps.map((c) => new THREE.Box3().setFromObject(c).min.y - ground.height(g.mover.pos)))
    toss?.stop()
    toss = null
    player.raise(0)
    cast.raise(0)
    latest = { [g.story.semesters]: jpeg }
    kept(addPhoto(g.story.semesters, jpeg, browserStorage()))
    document.exitPointerLock()
    await new Promise<void>((done) => { closePhoto = done; hud.showPhoto(jpeg, `Potret kenangan, ${label}`, done) })
    closePhoto = null
    hud.showPhoto(null)
    hideMotor = false
    cast.mood = new Map()
    g.shot = null
  }).then(() => next())

  // --- Motor ---

  const mount = () => {
    g.riding = true
    motor.seat.add(player.object)
    player.object.position.set(0, 0, 0)
    player.object.rotation.set(0, 0, 0)
    player.play('sit')
    player.ride(motor.grip)
    follow.reach = 5
  }
  const getOff = () => {
    g.riding = false
    g.bike = { ...g.bike, speed: 0, lean: 0 }
    g.mover = { pos: dismount(g.bike, outside.walls), heading: g.bike.heading, speed: 0 }
    scene.add(player.object)
    player.ride(null)
    follow.reach = 3.2
  }

  // --- Tombol ---

  /** Yang terjadi bila E ditekan sekarang. */
  const action = (): { text: string; run(): void } | null => {
    if (!idle(g)) return null
    const { room, here, story, mover } = g, near = (p: P2, d: number) => distance(mover.pos, p) < d
    if (g.riding && Math.abs(g.bike.speed) >= DISMOUNT_SPEED) return null
    if (g.riding && story.step?.kind !== 'pesan') return { text: 'Turun', run: getOff }
    const own = g.active?.action?.()
    if (own) return own
    if (staging.canTalk()) return { text: places.seatsAt(story.scene!.at) ? 'Duduk bareng' : 'Ngobrol', run: startTalk }
    if (story.step?.kind === 'pesan') return { text: 'Buka HP', run: openChat }
    const s = story.step, desk = here.room?.spots.meja
    if (s?.kind === 'ambil' && room === roomOf(s.at) && desk && near(desk.pos, 1.3)) {
      return { text: 'Ambil kartu nama', run() { here.room!.items.kartu.visible = false; next() } }
    }
    const bed = here.room?.spots.ranjang
    if (bed && story.status.energi < 100 && near(bed.pos, 0.9)) return { text: 'Istirahat', run: () => void change(g, () => story.apply({ energi: 100 })) }
    const shop = !room && !g.active && (['tanjakan', 'warteg'] as const).find((at) => near(shopOf(at)!.inside, 2))
    if (shop && story.scene?.at !== shop) return { text: `Makan (Rp${MEAL_PRICE}rb)`, run: () => void haveMeal(shop) }
    const door = places.doorway()
    if (door) return { text: DOOR_HINT[door], run: () => void (door === 'keluar' ? travel(places.leave) : enter(door)) }
    if (unlocked() && !room && near(g.bike.pos, MOUNT_DISTANCE)) return { text: 'Naik motor', run: mount }
    if (s?.kind === 'pergi' && s.ride && !room) return { text: s.ride, run: () => void travel(() => places.arrive(s.to)) }
    return null
  }
  const showMenu = () => { menuShownAt = performance.now(); g.bike = { ...g.bike, speed: 0 }; g.menu.show(!g.talk && !g.active?.modal); document.exitPointerLock() }
  const toggleMap = () => {
    if (!idle(g) && mode(g) !== 'peta') return
    minimap.toggleBig()
    if (!minimap.big) return lock()
    g.bike = { ...g.bike, speed: 0 }
    document.exitPointerLock()
  }
  canvas.addEventListener('click', () => { if (idle(g)) lock() })
  // Saat kursor terkunci, Esc hanya melepas kunci dan tidak sampai ke halaman.
  document.addEventListener('pointerlockchange', () => {
    // Kunci yang diminta tepat sebelum percakapan atau layar mini-game dibuka baru datang sekarang.
    if (document.pointerLockElement && (g.talk || g.active?.modal)) return document.exitPointerLock()
    if (!document.pointerLockElement && idle(g)) showMenu()
  })
  g.menu.onVolume = (jalur, level) => { volume[jalur] = level; saveVolume(volume); mixer.volume(volume); void sampler.play(jalur, level, voice.sample()) }
  g.menu.onClose = () => { sampler.stop(); if (!g.talk && !g.active?.modal) lock() }
  hud.onAdvance = advance
  hud.onChoice = choose
  phone.onAdvance = advance
  phone.onChoice = choose
  input.onChoice = (i) => { if (!g.talk && g.active) g.active.press?.(i); else choose(i) }
  input.onUndo = () => g.active?.press?.('batal')
  input.onConfirm = () => g.active?.press?.('periksa')
  input.onMenu = () => {
    if (!g.playing || g.busy) return
    if (minimap.big) return toggleMap()
    if (!g.menu.open) showMenu()
    else if (performance.now() - menuShownAt > 300) g.menu.close()
  }
  input.onMap = toggleMap
  // Pindah tab atau aplikasi saat kursor tidak terkunci tidak memunculkan menu, jadi motor dan mini-game dihentikan di sini.
  // Menekan tombol atau klik juga berarti pemain sudah kembali, supaya permainan tidak membeku bila `focus` tidak datang.
  for (const back of ['focus', 'keydown', 'pointerdown']) window.addEventListener(back, () => { g.away = false }, true)
  window.addEventListener('blur', () => {
    mixer.pause(true)
    g.bike = { ...g.bike, speed: 0 }
    if (g.playing && !paused(g) && !g.talk && g.active?.running) showMenu()
    g.away = true
  })
  input.onInteract = () => {
    if (g.retry) return g.retry()
    if (closePhoto) return closePhoto()
    if (g.talk) return advance()
    action()?.run()
  }
  void startScreen.started.then((chosen) => {
    g.name = chosen.nama
    g.story = new Story(CHAPTERS, chosen)
    g.story.onMission = () => { save(); score() }
    save()
    g.playing = true
    // Browser baru mengizinkan suara setelah pemain menekan tombol mulai.
    mixer.start()
    void voice.load()
    score()
    lock()
    if (g.story.chapter) void openChapter()
    else void hold(g, async () => { await cast.load(FRIENDS) })
  })

  // --- Setiap frame ---

  /** Lagu diputar sekali di awal setiap misi, lalu tinggal suara sekitar. */
  const score = () => mixer.music(['malam', 'hujan'].includes(g.story.mission?.time ?? world.time()) ? 'malam' : 'santai')
  const listen = () => {
    mixer.pause(g.away || g.menu.open)
    motion.engine(g.riding ? g.bike.speed : null)
    if (g.playing) mixer.loop(latar({ time: world.time(), room: g.room, shop: Math.min(...shops.map((s) => distance(g.mover.pos, s.inside))), crowd: g.here.room?.audience?.visible ? 0.3 : 0, applause: applause() }))
  }
  /** Tepuk tangan di aula: dari acaranya, atau saat ada baris yang disoraki. */
  const applause = () => (g.room === 'aula' ? Math.max(g.active?.applause?.() ?? 0, g.talk?.current?.cheer ? 0.8 : 0) : 0)
  let guide: { goal: P2; from: P2; path: P2[] } | null = null
  /** Tujuan sekarang di peta, beserta rute yang dihitung ulang setelah pemain cukup jauh berpindah. */
  const showGoal = () => {
    const s = g.story.step, { room, route } = g
    const at = s && ('to' in s ? s.to : 'at' in s ? s.at : null), target = g.active?.goal?.() ?? (at && (!roomOf(at) || roomOf(at) !== room) ? placeAt(at) : null)
    if (!target) { guide = null; return minimap.showGoal(null) }
    const goal = target, from = room ? DOORS[room] : g.mover.pos
    if (guide?.goal !== goal || distance(guide.from, from) > 8) guide = { goal, from, path: route(from, goal) }
    minimap.showGoal(goal, guide.path)
  }
  /** Keterangan di bawah tujuan: dari mini-game, atau sisa jalan. */
  const progress = (): string => {
    if (g.active?.running && g.active.progress) return g.active.progress()
    const left = guide && !g.talk ? routeLength(guide.path) : 0
    return left > ARRIVED ? `${Math.round(left / 10) * 10} m lagi` : ''
  }
  const walk = (dt: number) => {
    const { here, seat } = g, { pos } = g.mover
    g.mover = step(g.mover, mode(g) === 'jalan' ? input.state() : STILL, follow.yaw, dt, here.walls, g.story.status.energi <= 0)
    if (g.mover.speed > WALK_SPEED + 0.5) ran += g.mover.speed * dt
    if (ran >= METERS_PER_ENERGY) { ran -= METERS_PER_ENERGY; g.story.apply({ energi: -1 }) }
    if (seat || g.shot) return
    motion.step(distance(pos, g.mover.pos), g.mover.speed > WALK_SPEED + 0.5, () => ({ room: !!g.room, paved: world.paved(g.mover.pos) }))
    // Motor yang parkir dan orang lain mendorong pemain ke samping, bukan ditembus.
    for (const [x, z] of [...(motor.object.visible ? [g.bike.pos] : []), ...cast.standing(), ...(g.active?.solids?.() ?? [])]) {
      const dx = g.mover.pos[0] - x, dz = g.mover.pos[1] - z, away = Math.hypot(dx, dz)
      if (away < 0.6 && away > 1e-3) g.mover.pos = here.walls.move(g.mover.pos, [x + (dx / away) * 0.6, z + (dz / away) * 0.6], RADIUS)
    }
  }
  const drive = (dt: number) => {
    g.bike = ride(g.bike, mode(g) === 'motor' ? input.state() : STILL, dt, g.rideWalls)
    g.mover = { pos: g.bike.pos, heading: g.bike.heading, speed: 0 }
    motor.update(g.bike, dt)
    motor.object.position.y = ground.height(g.bike.pos)
    player.update(dt)
    if (Math.abs(g.bike.speed) > 1) follow.settle(g.bike.heading, dt)
  }
  const showPlayer = (dt: number) => {
    const { seat } = g, partner = g.talk && cast.speaker && cast.where(cast.speaker)
    if (seat) g.mover = { ...seat, speed: 0 }
    else if (partner) g.mover.heading = turnToward(g.mover.heading, Math.atan2(partner[0] - g.mover.pos[0], partner[1] - g.mover.pos[1]), dt * 6)
    const { pos, heading, speed } = g.mover
    player.object.position.set(pos[0], g.here.floor.height(pos), pos[1])
    player.object.rotation.y = heading
    player.lounge(!!seat && !!g.here.room?.lounge)
    player.play(seat ? 'sit' : speed < 0.15 ? 'idle' : speed < 2.6 ? 'walk' : 'run')
    player.update(dt, speed)
  }
  const eye = new THREE.Vector3()
  let last = g.story.status, bare = 0
  const update = (elapsed: number) => {
    // Jeda panjang, misalnya pindah tab, tidak menghabiskan waktu atau energi.
    const dt = Math.min(elapsed, 0.1), { story } = g, s = story.step
    // Di jelajah bebas tidak ada akhir misi, jadi setiap perubahan langsung disimpan.
    if (g.playing && !story.chapter && story.status !== last) { last = story.status; save() }
    if (g.riding) drive(dt)
    else walk(dt)
    if (g.active?.running && !paused(g) && !g.talk) g.active.update(dt)
    for (const game of everyGame) if (!game.running) game.linger?.(dt)
    motor.object.visible = !g.room && unlocked() && !hideMotor
    motor.headlight(world.time() === 'malam', g.riding)
    if (!g.riding) showPlayer(dt)
    for (const o of g.here.room?.moving ?? []) o.rotation.y += dt * 9
    g.here.room?.crowd?.(dt, applause())
    staging.catchUp()
    listen()
    if (toss) { toss.update(dt); player.raise(toss.lift); cast.raise(toss.lift); if (toss.peaked) landed() }
    const { shot, seat, room, playing } = g
    const host = s?.kind === 'ngobrol' && !g.talk ? cast.where(s.who) : null
    cast.update(dt, shot && !g.active ? [shot.eye.x, shot.eye.z] : g.mover.pos, host && distance(host, g.mover.pos) < WAVE_DISTANCE ? (s as { who: CastId }).who : null)
    if (idle(g) && s?.kind === 'pergi' && places.arrived(s.to)) next()

    // Permintaan kunci baru dijawab browser sesaat kemudian, jadi petunjuknya menunggu sebentar.
    bare = idle(g) && !document.pointerLockElement ? bare + elapsed : 0
    hud.askClick(bare > 0.3)
    const can = action()
    hud.showHint(can && `E - ${can.text}`)
    hud.showSpeed(g.riding ? g.bike.speed : null)
    showGoal()
    hud.showObjective(story.chapter ? labelOf(story.chapter) : '', playing && !shot ? story.objective || null : null, progress())
    hud.showStatus(playing && !shot ? story.status : null, story.semesters)
    const fov = g.riding ? 60 + 8 * Math.max(0, g.bike.speed / MAX_SPEED) : 60
    if (Math.abs(fov - camera.fov) > 0.05) {
      camera.fov += (fov - camera.fov) * Math.min(1, dt * 3)
      camera.updateProjectionMatrix()
      view.csm.updateFrustums()
    }
    if (playing) minimap.update(room ? DOORS[room] : g.mover.pos, g.mover.heading, motor.object.visible ? g.bike.pos : null)
    const at = g.focus ?? g.mover.pos
    // Saat duduk, kamera memandang lebih rendah supaya mejanya tidak tertutup kotak percakapan.
    eye.set(at[0], g.here.floor.height(at) - (seat && g.focus ? (g.here.room?.lounge ? 1.05 : 0.5) : 0), at[1])
    if (shot) { camera.position.copy(shot.eye); camera.lookAt(shot.look) } else follow.update(eye, dt, g.here.view, g.here.floor)
  }
  if (import.meta.env.DEV) exposeForTests(g, { mixer, places, staging, barisan, panggung, tossed: () => highest, susun: { praktikum, argumen }, antar: { angkut, kelas, berkas }, kuis: { presentasi, sidang }, update, enter })
  return { update, async loadRest() { await Promise.all([player.loadRest(), cast.loadRest()]) } }
}

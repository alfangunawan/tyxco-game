import * as THREE from 'three'
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { loadTexture, tryLoad } from '../core/assets.ts'
import type { Grip } from '../world/motor.ts'
import { curl, point, reach } from './reach.ts'
import { createToga, type Side, type Toga } from './toga.ts'

export type Action = 'idle' | 'walk' | 'run' | 'wave' | 'sit'
/** Isyarat badan atas, bisa dipakai sambil berdiri atau duduk. */
export type Gesture = 'talk' | 'laugh' | 'clap' | 'cheer'
type Motion = Action | Gesture
const FIRST: Motion[] = ['idle', 'walk', 'run', 'wave', 'sit']
/** Berkas besar yang dimuat setelah permainan bisa dimulai. */
const LATER: Motion[] = ['talk', 'laugh', 'clap', 'cheer']
/** Kaki dan pinggul; sisanya badan atas. */
const LOWER = /^Bip01(_(Pelvis|Spine|[LR]_(Thigh|Calf|Foot|Toe\w*)))?\./
/** Laju asli rekaman gerak (m/s), supaya langkah kaki cocok dengan perpindahan. */
const RECORDED_SPEED: Partial<Record<Motion, number>> = { walk: 1.4, run: 3.06 }
/** Tinggi tulang pinggul saat duduk di lantai (m). */
const SEATED_HIP = 0.13
const BLANK = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='

export interface Character {
  object: THREE.Object3D
  play(action: Action): void
  gesture(gesture: Gesture | null): void
  /** `speed` dalam m/s menyetel kecepatan langkah. */
  update(dt: number, speed?: number): void
  /** Duduk di motor: titik asal `object` menjadi pinggul, tangan dan kaki mengikuti `grip`. */
  ride(grip: Grip | null): void
  /** Duduk bersila di lantai; dipakai bersama gerak `sit`. */
  lounge(on: boolean): void
  /** Mengangkat kedua tangan dan wajah; 1 setinggi-tingginya. */
  raise(amount: number): void
  /** Memuat gerak yang ditunda. */
  loadRest(): Promise<void>
  /** Memakai atau melepas toga beserta topinya. */
  toga(on: boolean): void
  tassel(side: Side, part?: number): void
  /** Topi yang sedang dipakai. */
  readonly cap: THREE.Object3D | null
}

function fbx(path: string) {
  const manager = new THREE.LoadingManager()
  // Berkas FBX menunjuk tekstur di komputer pembuatnya; tekstur kita pasang sendiri.
  manager.setURLModifier((url) => (url.endsWith('.fbx') ? url : BLANK))
  return tryLoad(path, () => new FBXLoader(manager).loadAsync(`/assets/${path}`))
}

interface Halves { lower: THREE.AnimationClip; upper: THREE.AnimationClip }
const clips = new Map<Motion[], Promise<Map<Motion, Halves>>>()

/** Gerak dipakai bersama semua karakter. Perpindahan maju dibuang agar berjalan di tempat. */
function loadClips(names: Motion[]) {
  const known = clips.get(names)
  if (known) return known
  const loading = Promise.all(names.map(async (action) => {
    const source = await fbx(`gerak/${action}.fbx`)
    const clip = source?.animations[0]
    if (!clip) return null
    clip.tracks = clip.tracks.filter((t) => (t.name.startsWith('Bip01') && t.name.endsWith('.quaternion')) || t.name === 'Bip01.position')
    for (const t of clip.tracks) {
      if (t.name !== 'Bip01.position') continue
      for (let i = 0; i < t.values.length; i += 3) { t.values[i] = 0; t.values[i + 2] = 0 }
    }
    const half = (keep: boolean) => new THREE.AnimationClip(action, clip.duration, clip.tracks.filter((t) => LOWER.test(t.name) === keep))
    return [action, { lower: half(true), upper: half(false) }] as const
  })).then((list) => new Map(list.filter((x) => x !== null)))
  clips.set(names, loading)
  return loading
}

async function material(name: string, part: 'body' | 'head' | 'opacity'): Promise<THREE.MeshStandardMaterial> {
  if (part === 'opacity') {
    const map = await loadTexture(`karakter/${name}/opacity_color.png`, true)
    const hair = new THREE.MeshStandardMaterial({ map, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.75, color: map ? 0xffffff : 0x1a1512 })
    // Kedua sisi helai memakai normal yang sama, supaya cahayanya menyatu dengan kulit kepala.
    hair.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
    }
    return hair
  }
  const [map, normalMap] = await Promise.all([
    loadTexture(`karakter/${name}/${part}_color.jpg`, true), loadTexture(`karakter/${name}/${part}_normal.jpg`, false),
  ])
  return new THREE.MeshStandardMaterial({ map, normalMap, roughness: part === 'head' ? 0.62 : 0.85, color: map ? 0xffffff : 0x8a7564 })
}

/** Normal helai rambut dari pabriknya melintir sehingga tampak seperti jaring; di sini dibuat menjauhi pusat rambut. */
export function smoothHair(geometry: THREE.BufferGeometry, materialIndex: number) {
  const position = geometry.getAttribute('position'), normal = geometry.getAttribute('normal')
  const box = new THREE.Box3(), p = new THREE.Vector3(), center = new THREE.Vector3()
  const each = (visit: (i: number) => void) => {
    for (const g of geometry.groups) if (g.materialIndex === materialIndex) for (let k = g.start; k < g.start + g.count; k++) visit(geometry.index ? geometry.index.getX(k) : k)
  }
  each((i) => box.expandByPoint(p.fromBufferAttribute(position, i)))
  box.getCenter(center)
  each((i) => { p.fromBufferAttribute(position, i).sub(center).normalize(); normal.setXYZ(i, p.x, p.y, p.z) })
  normal.needsUpdate = true
}

const models = new Map<string, Promise<THREE.Group | null>>()

async function loadModel(name: string): Promise<THREE.Group | null> {
  const model = await fbx(`karakter/${name}/model.fbx`)
  if (!model) return null
  model.scale.setScalar(0.01)
  const skins: THREE.SkinnedMesh[] = []
  model.traverse((o) => { if (o instanceof THREE.SkinnedMesh) skins.push(o) })
  for (const skin of skins) {
    const list = Array.isArray(skin.material) ? skin.material : [skin.material]
    list.forEach((m, i) => { if (/opacity/.test(m.name)) smoothHair(skin.geometry, i) })
    const made = await Promise.all(list.map((m) => material(name, /opacity/.test(m.name) ? 'opacity' : /head/.test(m.name) ? 'head' : 'body')))
    skin.material = Array.isArray(skin.material) ? made : made[0]
    skin.castShadow = skin.receiveShadow = true
    // Kotak batas mengikuti pose awal, jadi karakter bisa hilang saat bergerak bila disaring.
    skin.frustumCulled = false
  }
  for (const light of model.children.filter((c) => c instanceof THREE.Light)) model.remove(light)
  return model
}

/** Karakter bernama sama berbagi bentuk dan tekstur, jadi memanggilnya berulang kali murah. */
export async function loadCharacter(name: string): Promise<Character> {
  const object = new THREE.Group()
  if (!models.has(name)) models.set(name, loadModel(name))
  const [source, motions] = await Promise.all([models.get(name)!, loadClips(FIRST)])
  const model = source && (clone(source) as THREE.Group)
  if (!model) {
    const capsule = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.2, 8, 16), new THREE.MeshStandardMaterial({ color: 0x4a6fa5 }))
    capsule.position.y = 0.88
    capsule.castShadow = true
    object.add(capsule)
    return { object, play() {}, gesture() {}, update() {}, ride() {}, lounge() {}, raise() {}, async loadRest() {}, toga() {}, tassel() {}, cap: null }
  }

  object.add(model)

  const mixer = new THREE.AnimationMixer(model)
  const actions = new Map<string, THREE.AnimationAction>()
  const learn = (list: Map<Motion, Halves>) => {
    for (const [motion, { lower, upper }] of list) {
      actions.set(`lower ${motion}`, mixer.clipAction(lower))
      actions.set(`upper ${motion}`, mixer.clipAction(upper))
    }
  }
  learn(motions)
  /** Badan atas dan bawah berganti gerak sendiri-sendiri. */
  const playing: Record<'lower' | 'upper', Motion | null> = { lower: null, upper: null }
  let current: Action = 'idle', expression: Gesture | null = null
  const switchTo = (half: 'lower' | 'upper', motion: Motion) => {
    const next = actions.get(`${half} ${motion}`), before = playing[half], previous = before && actions.get(`${half} ${before}`)
    if (motion === before || !next) return
    playing[half] = motion
    next.reset().fadeIn(previous ? 0.2 : 0).play()
    if (previous) previous.fadeOut(0.2)
  }
  const pose = () => {
    switchTo('lower', current)
    switchTo('upper', expression && actions.has(`upper ${expression}`) ? expression : current)
  }
  let grip: Grip | null = null
  const bone = (name: string) => model.getObjectByName(`Bip01_${name}`)
  const limbs = (['L', 'R'] as const).flatMap((s, i) => [
    { part: 'hands' as const, i, bones: [bone(`${s}_UpperArm`), bone(`${s}_Forearm`), bone(`${s}_Hand`)] },
    { part: 'feet' as const, i, bones: [bone(`${s}_Thigh`), bone(`${s}_Calf`), bone(`${s}_Foot`)] },
  ])
  const hip = model.getObjectByName('Bip01')
  const spine = bone('Spine')
  const fingers = (['L', 'R'] as const).map((s) => ({
    hand: bone(`${s}_Hand`), knuckle: bone(`${s}_Finger2`),
    joints: [1, 2, 3, 4].flatMap((f) => ['', '1', '2'].map((j) => bone(`${s}_Finger${f}${j}`))),
  }))
  const target = new THREE.Vector3(), bend = new THREE.Vector3(), turn = new THREE.Quaternion()
  const hold = (g: Grip) => {
    if (hip) model.position.y = -hip.position.y * model.scale.y
    object.updateWorldMatrix(true, true)
    object.getWorldQuaternion(turn)
    if (spine) curl(spine, turn, 0.16)
    for (const { part, i, bones: [upper, lower, tip] } of limbs) {
      if (!upper || !lower || !tip) continue
      const out = i === 0 ? 1 : -1
      // Siku menonjol ke luar dan bawah, lutut ke depan atas.
      if (part === 'hands') bend.set(out * 0.7, -0.6, -0.4)
      else bend.set(out * 0.25, 0.6, 1)
      reach(upper, lower, tip, g[part][i].getWorldPosition(target), bend.normalize().applyQuaternion(turn))
    }
    fingers.forEach(({ hand, knuckle, joints }) => {
      if (!hand || !knuckle) return
      // Punggung tangan sedikit menunduk ke depan, lalu jari melingkari gagang.
      point(hand, knuckle, bend.set(0, -0.25, 1).normalize().applyQuaternion(turn))
      for (const joint of joints) if (joint) curl(joint, turn, 0.96)
    })
  }
  /** Menurunkan pinggul ke lantai lalu melipat kedua kaki; badan atas tetap memakai gerak duduk. */
  const crossLegs = () => {
    if (hip) model.position.y = SEATED_HIP - hip.position.y * model.scale.y
    object.updateWorldMatrix(true, true)
    object.getWorldQuaternion(turn)
    const at = (x: number, y: number, z: number, v: THREE.Vector3) => object.localToWorld(v.set(x, y, z))
    for (const { part, i, bones: [thigh, calf, foot] } of limbs) {
      if (part !== 'feet' || !thigh || !calf || !foot) continue
      const out = i === 0 ? 1 : -1, toe = bone(`${i === 0 ? 'L' : 'R'}_Toe0`)
      // Lutut membuka ke samping, pergelangan kaki bersilang di depan; kaki kiri sedikit di depan kanan.
      reach(thigh, calf, foot, at(-out * 0.13, 0.085, i === 0 ? 0.36 : 0.25, target), bend.set(out, 0.22, 0.25).normalize().applyQuaternion(turn))
      if (toe) point(foot, toe, bend.set(-out, -0.12, 0.35).normalize().applyQuaternion(turn))
    }
  }
  const head = bone('Head')
  const handsUp = () => {
    object.updateWorldMatrix(true, true)
    object.getWorldQuaternion(turn)
    for (const { part, i, bones: [upper, lower, tip] } of limbs) {
      if (part !== 'hands' || !upper || !lower || !tip) continue
      const out = i === 0 ? 1 : -1, high = object.localToWorld(target.set(out * 0.34, 2.02, 0.14)).clone()
      reach(upper, lower, tip, tip.getWorldPosition(target).lerp(high, raised), bend.set(out, -0.2, 0.25).normalize().applyQuaternion(turn))
    }
    if (head) curl(head, turn, -0.38 * raised)
  }
  let low = false, raised = 0, gown: Toga | null = null
  const character: Character = {
    object,
    play(action) { current = action; pose() },
    gesture(next) { expression = next; pose() },
    update(dt, speed = 0) {
      const recorded = RECORDED_SPEED[current]
      for (const half of ['lower', 'upper']) actions.get(`${half} ${current}`)?.setEffectiveTimeScale(recorded ? Math.max(0.4, speed / recorded) : 1)
      mixer.update(Math.min(dt, 0.1))
      if (grip) hold(grip)
      else if (low) crossLegs()
      else if (raised) handsUp()
      if (gown?.on) gown.update()
    },
    ride(next) {
      grip = next
      if (!next) model.position.y = 0
    },
    raise(amount) { raised = amount },
    lounge(on) {
      if (low && !on) model.position.y = 0
      low = on
    },
    async loadRest() { learn(await loadClips(LATER)); pose() },
    toga(on) { if (on) gown ??= createToga(name, model, object); if (gown) gown.on = on },
    tassel(side, part) { gown?.tassel(side, part) },
    get cap() { return gown?.on ? gown.cap : null },
  }
  character.play('idle')
  mixer.update(0)
  return character
}

/** Orang banyak: salinan bergiliran dari karakter yang disebut. */
export const crowd = (names: string[], count: number): Promise<Character[]> =>
  Promise.all(Array.from({ length: count }, async (_, k) => {
    const character = await loadCharacter(names[k % names.length])
    // Salinan kedua memakai baju yang warnanya sedikit berbeda.
    if (k >= names.length) character.object.traverse((o) => {
      if (!(o instanceof THREE.SkinnedMesh) || !Array.isArray(o.material)) return
      const body = (o.material[0] as THREE.MeshStandardMaterial).clone()
      body.color.setHSL((k * 0.27) % 1, 0.3, 0.72)
      o.material = [body, ...o.material.slice(1)]
    })
    return character
  }))

import * as THREE from 'three'
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js'
import { loadTexture, tryLoad } from '../core/assets.ts'
import type { Grip } from '../world/motor.ts'
import { curl, point, reach } from './reach.ts'

export type Action = 'idle' | 'walk' | 'run' | 'talk' | 'wave' | 'sit'
const FIRST: Action[] = ['idle', 'walk', 'run', 'wave', 'sit']
/** Berkas besar yang dimuat setelah permainan bisa dimulai. */
const LATER: Action[] = ['talk']
/** Laju asli rekaman gerak (m/s), supaya langkah kaki cocok dengan perpindahan. */
const RECORDED_SPEED: Partial<Record<Action, number>> = { walk: 1.4, run: 3.06 }
const BLANK = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='

export interface Character {
  object: THREE.Object3D
  play(action: Action): void
  /** `speed` dalam m/s menyetel kecepatan langkah. */
  update(dt: number, speed?: number): void
  /** Duduk di motor: titik asal `object` menjadi pinggul, tangan dan kaki mengikuti `grip`. */
  ride(grip: Grip | null): void
  /** Memuat gerak yang ditunda. */
  loadRest(): Promise<void>
}

function fbx(path: string) {
  const manager = new THREE.LoadingManager()
  // Berkas FBX menunjuk tekstur di komputer pembuatnya; tekstur kita pasang sendiri.
  manager.setURLModifier((url) => (url.endsWith('.fbx') ? url : BLANK))
  return tryLoad(path, () => new FBXLoader(manager).loadAsync(`/assets/${path}`))
}

const clips = new Map<Action[], Promise<Map<Action, THREE.AnimationClip>>>()

/** Gerak dipakai bersama semua karakter. Perpindahan maju dibuang agar berjalan di tempat. */
function loadClips(names: Action[]) {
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
    return [action, clip] as const
  })).then((list) => new Map(list.filter((x) => x !== null)))
  clips.set(names, loading)
  return loading
}

async function material(name: string, part: 'body' | 'head' | 'opacity'): Promise<THREE.MeshStandardMaterial> {
  if (part === 'opacity') {
    const map = await loadTexture(`karakter/${name}/opacity_color.png`, true)
    return new THREE.MeshStandardMaterial({ map, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.75, color: map ? 0xffffff : 0x1a1512 })
  }
  const [map, normalMap] = await Promise.all([
    loadTexture(`karakter/${name}/${part}_color.jpg`, true), loadTexture(`karakter/${name}/${part}_normal.jpg`, false),
  ])
  return new THREE.MeshStandardMaterial({ map, normalMap, roughness: part === 'head' ? 0.62 : 0.85, color: map ? 0xffffff : 0x8a7564 })
}

export async function loadCharacter(name: string): Promise<Character> {
  const object = new THREE.Group()
  const [model, motions] = await Promise.all([fbx(`karakter/${name}/model.fbx`), loadClips(FIRST)])
  if (!model) {
    const capsule = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.2, 8, 16), new THREE.MeshStandardMaterial({ color: 0x4a6fa5 }))
    capsule.position.y = 0.88
    capsule.castShadow = true
    object.add(capsule)
    return { object, play() {}, update() {}, ride() {}, async loadRest() {} }
  }

  model.scale.setScalar(0.01)
  const skins: THREE.SkinnedMesh[] = []
  model.traverse((o) => { if (o instanceof THREE.SkinnedMesh) skins.push(o) })
  for (const skin of skins) {
    const list = Array.isArray(skin.material) ? skin.material : [skin.material]
    const made = await Promise.all(list.map((m) => material(name, /opacity/.test(m.name) ? 'opacity' : /head/.test(m.name) ? 'head' : 'body')))
    skin.material = Array.isArray(skin.material) ? made : made[0]
    skin.castShadow = skin.receiveShadow = true
    // Kotak batas mengikuti pose awal, jadi karakter bisa hilang saat bergerak bila disaring.
    skin.frustumCulled = false
  }
  for (const light of model.children.filter((c) => c instanceof THREE.Light)) model.remove(light)
  object.add(model)

  const mixer = new THREE.AnimationMixer(model)
  const actions = new Map([...motions].map(([name, clip]) => [name, mixer.clipAction(clip)]))
  let current: Action | null = null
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
  const character: Character = {
    object,
    play(action) {
      if (action === current) return
      const next = actions.get(action), previous = current && actions.get(current)
      current = action
      if (!next) return
      next.reset().fadeIn(previous ? 0.2 : 0).play()
      if (previous) previous.fadeOut(0.2)
    },
    update(dt, speed = 0) {
      const recorded = current && RECORDED_SPEED[current]
      if (current) actions.get(current)?.setEffectiveTimeScale(recorded ? Math.max(0.4, speed / recorded) : 1)
      mixer.update(Math.min(dt, 0.1))
      if (grip) hold(grip)
    },
    ride(next) {
      grip = next
      if (!next) model.position.y = 0
    },
    async loadRest() {
      for (const [name, clip] of await loadClips(LATER)) actions.set(name, mixer.clipAction(clip))
      if (!current || !LATER.includes(current)) return
      const waiting = current
      current = 'idle'
      character.play(waiting)
    },
  }
  character.play('idle')
  mixer.update(0)
  return character
}

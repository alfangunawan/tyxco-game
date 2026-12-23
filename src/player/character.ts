import * as THREE from 'three'
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js'
import { loadTexture, tryLoad } from '../core/assets.ts'

export type Action = 'idle' | 'walk' | 'run' | 'talk' | 'wave'
const ACTIONS: Action[] = ['idle', 'walk', 'run', 'talk', 'wave']
/** Laju asli rekaman gerak (m/s), supaya langkah kaki cocok dengan perpindahan. */
const RECORDED_SPEED: Partial<Record<Action, number>> = { walk: 1.4, run: 3.06 }
const BLANK = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='

export interface Character {
  object: THREE.Object3D
  play(action: Action): void
  /** `speed` dalam m/s menyetel kecepatan langkah. */
  update(dt: number, speed?: number): void
}

function fbx(path: string) {
  const manager = new THREE.LoadingManager()
  // Berkas FBX menunjuk tekstur di komputer pembuatnya; tekstur kita pasang sendiri.
  manager.setURLModifier((url) => (url.endsWith('.fbx') ? url : BLANK))
  return tryLoad(path, () => new FBXLoader(manager).loadAsync(`/assets/${path}`))
}

let clips: Promise<Map<Action, THREE.AnimationClip>> | null = null

/** Gerak dipakai bersama semua karakter. Perpindahan maju dibuang agar berjalan di tempat. */
function loadClips() {
  clips ??= Promise.all(ACTIONS.map(async (action) => {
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
  return clips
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
  const [model, motions] = await Promise.all([fbx(`karakter/${name}/model.fbx`), loadClips()])
  if (!model) {
    const capsule = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.2, 8, 16), new THREE.MeshStandardMaterial({ color: 0x4a6fa5 }))
    capsule.position.y = 0.88
    capsule.castShadow = true
    object.add(capsule)
    return { object, play() {}, update() {} }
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
    },
  }
  character.play('idle')
  mixer.update(0)
  return character
}

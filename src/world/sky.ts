import * as THREE from 'three'
import { Sky } from 'three/addons/objects/Sky.js'
import { loadHdr, type SkyMap } from '../core/assets.ts'
import type { View } from '../core/renderer.ts'

export type TimeOfDay = 'siang' | 'sore' | 'malam' | 'hujan'
export interface Sun {
  /** Arah datang sinar, dari matahari ke tanah. */
  direction: THREE.Vector3
  color: number
  intensity: number
  fog: number
  /** Awal dan akhir kabut (m). */
  haze: [number, number]
}

/** Arah sinar dari ketinggian matahari dan arah datangnya (90 = dari timur, 270 = dari barat). */
function rays(elevation: number, azimuth: number): THREE.Vector3 {
  const e = THREE.MathUtils.degToRad(elevation), a = THREE.MathUtils.degToRad(azimuth)
  return new THREE.Vector3(-Math.sin(a) * Math.cos(e), -Math.sin(e), Math.cos(a) * Math.cos(e))
}

const SUNS: Record<TimeOfDay, Sun> = {
  siang: { direction: rays(58, 60), color: 0xfff1dc, intensity: 5, fog: 0xb9cbd8, haze: [150, 1500] },
  sore: { direction: rays(13, 278), color: 0xff9650, intensity: 5.5, fog: 0xd2a07c, haze: [150, 1500] },
  // Pada malam hari `matahari` adalah bulan.
  malam: { direction: rays(38, 110), color: 0xa4bcf0, intensity: 0.5, fog: 0x070b13, haze: [80, 900] },
  hujan: { direction: rays(65, 60), color: 0xdfe6ee, intensity: 0.9, fog: 0x626c73, haze: [70, 900] },
}
export const isTime = (t: string | null): t is TimeOfDay => t !== null && Object.hasOwn(SUNS, t)
export const sunFor = (t: TimeOfDay): Sun => ({ ...SUNS[t], direction: SUNS[t].direction.clone() })

const LOOK: Record<TimeOfDay, { turbidity: number; rayleigh: number; exposure: number; ambient: number }> = {
  siang: { turbidity: 3, rayleigh: 1.2, exposure: 0.8, ambient: 0.16 },
  sore: { turbidity: 7, rayleigh: 2.2, exposure: 0.85, ambient: 0.35 },
  malam: { turbidity: 3, rayleigh: 1, exposure: 1, ambient: 0.04 },
  hujan: { turbidity: 9, rayleigh: 1, exposure: 0.8, ambient: 0.14 },
}

const HDR: Record<TimeOfDay, string> = { siang: 'kloofendal_48d_partly_cloudy_puresky', sore: 'belfast_sunset_puresky', malam: 'qwantani_moonrise_puresky', hujan: 'overcast_soil_puresky' }
/** Setelan khusus langit HDR. */
const HDR_LOOK: Record<TimeOfDay, { exposure: number; ambient: number; background: number }> = {
  siang: { exposure: 1, ambient: 1.35, background: 1 },
  sore: { exposure: 0.95, ambient: 0.85, background: 0.5 },
  malam: { exposure: 1.15, ambient: 0.19, background: 0.1 },
  hujan: { exposure: 0.9, ambient: 0.52, background: 0.55 },
}

export function createSky(view: View) {
  const { scene, renderer, csm } = view
  const sky = new Sky()
  sky.scale.setScalar(2000)
  sky.frustumCulled = false
  sky.onBeforeRender = (_r, _s, camera) => { sky.position.copy(camera.position); sky.updateMatrixWorld() }
  scene.add(sky)
  const pmrem = new THREE.PMREMGenerator(renderer)
  let environment: THREE.WebGLRenderTarget | null = null

  const veil = document.createElement('div')
  veil.style.cssText = 'position:absolute;inset:0;background:#000;opacity:0'
  document.querySelector('#ui')!.prepend(veil)
  const fade = (opacity: number, seconds: number) =>
    veil.animate([{ opacity: getComputedStyle(veil).opacity }, { opacity }], { duration: seconds * 1000, fill: 'forwards' }).finished

  let ambientLight = 1, indoors = 1
  const maps = new Map<TimeOfDay, Promise<SkyMap | null>>()
  const load = (t: TimeOfDay) => {
    if (!maps.has(t)) maps.set(t, loadHdr(HDR[t]))
    return maps.get(t)!
  }

  function applySun(sun: Sun, exposure: number, ambient: number) {
    ambientLight = ambient
    scene.environmentIntensity = ambient * indoors
    scene.fog = new THREE.Fog(sun.fog, ...sun.haze)
    renderer.toneMappingExposure = exposure
    csm.lightDirection.copy(sun.direction)
    for (const light of csm.lights) { light.color.set(sun.color); light.intensity = sun.intensity }
  }

  function apply(t: TimeOfDay, map: SkyMap | null) {
    const sun = sunFor(t), look = LOOK[t], u = sky.material.uniforms
    sky.visible = !map
    scene.backgroundIntensity = 1
    if (map) {
      // Putar foto langit supaya mataharinya searah dengan lampu matahari.
      const azimuth = Math.atan2(-sun.direction.z, -sun.direction.x)
      const turn = azimuth - (map.sunAzimuth - Math.PI)
      scene.background = scene.environment = map.texture
      scene.backgroundRotation.set(0, -turn, 0)
      scene.environmentRotation.set(0, -turn, 0)
      scene.backgroundIntensity = HDR_LOOK[t].background
      return applySun(sun, HDR_LOOK[t].exposure, HDR_LOOK[t].ambient)
    }
    // Langit buatan hanya cocok untuk siang dan sore; selain itu warna polos.
    const plain = t === 'malam' || t === 'hujan'
    scene.background = plain ? new THREE.Color(sun.fog) : null
    scene.environmentRotation.set(0, 0, 0)
    u.sunPosition.value.copy(sun.direction).negate()
    u.turbidity.value = look.turbidity
    u.rayleigh.value = look.rayleigh
    u.mieCoefficient.value = 0.004
    u.mieDirectionalG.value = 0.8

    // Matahari sudah diwakili lampu, jadi cakramnya tidak ikut ke cahaya lingkungan.
    u.showSunDisc.value = 0
    const box = new THREE.Scene()
    sky.position.set(0, 0, 0)
    box.add(sky)
    environment?.dispose()
    environment = pmrem.fromScene(box, 0, 1, 3000)
    scene.add(sky)
    u.showSunDisc.value = 1
    sky.visible = !plain

    scene.environment = environment.texture
    applySun(sun, look.exposure, look.ambient)
  }

  return {
    preload: load,
    /** Di dalam ruangan cahaya langit jauh berkurang. */
    indoors(on: boolean) {
      indoors = on ? 0.7 : 1
      scene.environmentIntensity = ambientLight * indoors
    },
    /** Redupkan layar, ganti pencahayaan, lalu terangkan lagi. `seconds` 0 berarti langsung. `onApply` dipanggil saat gelap. */
    async set(t: TimeOfDay, seconds = 1.5, onApply?: () => void): Promise<void> {
      const map = await load(t)
      const change = () => { apply(t, map); onApply?.() }
      if (!seconds) return change()
      await fade(1, seconds / 2)
      change()
      await fade(0, seconds / 2)
    },
  }
}

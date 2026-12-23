import * as THREE from 'three'
import { Sky } from 'three/addons/objects/Sky.js'
import type { View } from '../core/renderer.ts'

export type TimeOfDay = 'siang' | 'sore'
export interface Sun {
  /** Arah datang sinar, dari matahari ke tanah. */
  direction: THREE.Vector3
  color: number
  intensity: number
  fog: number
}

/** Arah sinar dari ketinggian matahari dan arah datangnya (90 = dari timur, 270 = dari barat). */
function rays(elevation: number, azimuth: number): THREE.Vector3 {
  const e = THREE.MathUtils.degToRad(elevation), a = THREE.MathUtils.degToRad(azimuth)
  return new THREE.Vector3(-Math.sin(a) * Math.cos(e), -Math.sin(e), Math.cos(a) * Math.cos(e))
}

const SUNS: Record<TimeOfDay, Sun> = {
  siang: { direction: rays(58, 60), color: 0xfff1dc, intensity: 5, fog: 0xb9cbd8 },
  sore: { direction: rays(13, 278), color: 0xffa860, intensity: 4, fog: 0xd9ab84 },
}
export const sunFor = (t: TimeOfDay): Sun => ({ ...SUNS[t], direction: SUNS[t].direction.clone() })

const LOOK: Record<TimeOfDay, { turbidity: number; rayleigh: number; exposure: number; ambient: number }> = {
  siang: { turbidity: 3, rayleigh: 1.2, exposure: 0.8, ambient: 0.16 },
  sore: { turbidity: 7, rayleigh: 2.2, exposure: 0.85, ambient: 0.35 },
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

  function apply(t: TimeOfDay) {
    const sun = sunFor(t), look = LOOK[t], u = sky.material.uniforms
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

    scene.environment = environment.texture
    scene.environmentIntensity = look.ambient
    scene.fog = new THREE.Fog(sun.fog, 150, 1500)
    renderer.toneMappingExposure = look.exposure
    csm.lightDirection.copy(sun.direction)
    for (const light of csm.lights) { light.color.set(sun.color); light.intensity = sun.intensity }
  }

  return {
    /** Redupkan layar, ganti pencahayaan, lalu terangkan lagi. `seconds` 0 berarti langsung. */
    async set(t: TimeOfDay, seconds = 1.5): Promise<void> {
      if (!seconds) return apply(t)
      await fade(1, seconds / 2)
      apply(t)
      await fade(0, seconds / 2)
    },
  }
}

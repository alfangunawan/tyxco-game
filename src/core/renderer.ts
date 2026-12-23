import * as THREE from 'three'
import { CSM } from 'three/addons/csm/CSM.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js'
import { N8AOPass } from 'n8ao'
import { nextScale, type QualitySettings } from './quality.ts'

export interface View {
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  csm: CSM
  /** Mati saat bench supaya angka fps bisa dibandingkan. */
  autoScale: boolean
  /** Wajib dipanggil untuk setiap material yang menerima bayangan. */
  register(material: THREE.Material): void
  render(dt: number): void
  /** Menyiapkan shader semua benda untuk lampu yang ada sekarang, supaya tidak tersendat saat layar terang. */
  prepare(): Promise<void>
}

const SHADOW_DISTANCE = 250

export function createView(canvas: HTMLCanvasElement, settings: QualitySettings): View {
  const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance', antialias: false })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.AgXToneMapping

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(60, 1, 0.2, 2500)
  const csm = new CSM({
    camera, parent: scene, cascades: settings.cascades, maxFar: SHADOW_DISTANCE, mode: 'practical',
    shadowMapSize: settings.shadowSize, lightDirection: new THREE.Vector3(0.3, -1, 0.3).normalize(), lightMargin: 200,
  })
  for (const light of csm.lights) light.shadow.normalBias = 0.05

  const composer = new EffectComposer(renderer)
  if (settings.ao) {
    const ao = new N8AOPass(scene, camera, 1, 1)
    ao.setQualityMode('Performance')
    Object.assign(ao.configuration, { aoRadius: 2, distanceFalloff: 1, intensity: 2.5, halfRes: true, gammaCorrection: false })
    // Benda transparan tidak digambar dua kali lagi demi bayangan sela: mahal, dan pendar lampu jadi kotak.
    Object.assign(ao, { autoDetectTransparency: false })
    composer.addPass(ao)
  } else {
    composer.addPass(new RenderPass(scene, camera))
  }
  composer.addPass(new OutputPass())
  composer.addPass(new SMAAPass())

  let scale = 1
  const resize = () => {
    const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight)
    const ratio = Math.min(window.devicePixelRatio, settings.maxPixelRatio) * scale
    renderer.setPixelRatio(ratio)
    renderer.setSize(w, h)
    composer.setPixelRatio(ratio)
    composer.setSize(w, h)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    csm.updateFrustums()
  }
  resize()
  window.addEventListener('resize', resize)

  let elapsed = 0, frames = 0
  /** Sasaran gambar sejenis milik efek layar; shader untuk layar langsung berbeda. */
  const offscreen = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType })
  const view: View = {
    renderer, scene, camera, csm, autoScale: true,
    register(material) {
      const own = material.onBeforeCompile
      csm.setupMaterial(material)
      const shadows = material.onBeforeCompile
      material.onBeforeCompile = (shader, r) => { own.call(material, shader, r); shadows.call(material, shader, r) }
      // Tanpa kunci ini, material dengan sisipan shader berbeda dianggap sama oleh Three.js.
      material.customProgramCacheKey = () => `${own}|${material.userData.variant ?? ''}`
    },
    render(dt) {
      elapsed += dt
      frames++
      if (elapsed >= 1.5) {
        const next = nextScale(scale, (elapsed / frames) * 1000)
        if (view.autoScale && next !== scale) { scale = next; resize() }
        elapsed = frames = 0
      }
      camera.updateMatrixWorld()
      csm.update()
      composer.render(dt)
    },
    async prepare() {
      renderer.setRenderTarget(offscreen)
      const compiled = renderer.compileAsync(scene, camera)
      renderer.setRenderTarget(null)
      await compiled
    },
  }
  return view
}

import * as THREE from 'three'
import { seeded } from './plants.ts'

const DROPS = 4000, SPLASHES = 700
/** Kotak hujan di sekitar kamera (m): lebar dan tinggi. */
const BOX = 30, HIGH = 15
/** Peta tinggi atap di sekitar kamera: lebar, ketinggian kamera pengukur, dan seberapa jauh boleh bergeser. */
const COVER = 48, TOP = 60, DEPTH = 62, STEP = 6

const roof = `
uniform sampler2D cover;
uniform vec2 center;
uniform vec3 eye;
uniform float time;
varying vec2 vAt;
varying float vShow;
/** Ketinggian benda teratas di titik ini: atap, kanopi, tajuk pohon, atau tanah. */
float roofAt(vec2 p) {
  vec2 uv = vec2(p.x - center.x, center.y - p.y) / ${COVER.toFixed(1)} + 0.5;
  return ${TOP.toFixed(1)} - texture2D(cover, uv).r * ${DEPTH.toFixed(1)};
}`

function layer(count: number, uniforms: Record<string, THREE.IUniform>, vertex: string, fragment: string): THREE.Mesh {
  const quad = new THREE.PlaneGeometry(2, 2), geometry = new THREE.InstancedBufferGeometry(), random = seeded(count)
  geometry.index = quad.index
  geometry.setAttribute('position', quad.getAttribute('position'))
  geometry.setAttribute('seed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: count * 3 }, random), 3))
  geometry.instanceCount = count
  const material = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 seed;\n${roof}\nvoid main() {\nvAt = position.xy;\n${vertex}\n}`,
    fragmentShader: `varying vec2 vAt;\nvarying float vShow;\nvoid main() {\n${fragment}\n}`,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 5
  return mesh
}

export interface Rain {
  object: THREE.Object3D
  set(on: boolean): void
  update(camera: THREE.Camera, dt: number, renderer: THREE.WebGLRenderer, scene: THREE.Scene): void
}

export function createRain(): Rain {
  const object = new THREE.Group()
  object.name = 'hujan'
  object.visible = false
  const map = new THREE.WebGLRenderTarget(256, 256, { depthTexture: new THREE.DepthTexture(256, 256) })
  const uniforms = { cover: { value: map.depthTexture }, center: { value: new THREE.Vector2(Infinity, 0) }, eye: { value: new THREE.Vector3() }, time: { value: 0 } }
  object.add(
    layer(DROPS, uniforms, `
      vec3 p;
      p.xz = eye.xz + mod(seed.xz * ${BOX.toFixed(1)} - eye.xz, ${BOX.toFixed(1)}) - ${(BOX / 2).toFixed(1)};
      p.y = eye.y + mod(seed.y * ${HIGH.toFixed(1)} - time * (8.5 + seed.x) - eye.y, ${HIGH.toFixed(1)}) - 4.0;
      vec3 fall = normalize(vec3(0.07, -1.0, 0.04)), side = normalize(cross(fall, p - cameraPosition));
      float away = distance(p, cameraPosition), width = max(0.0028, away * 0.0008);
      vShow = 0.62 * smoothstep(0.4, 1.6, away) * (1.0 - smoothstep(11.0, 15.0, away));
      p += side * position.x * width - fall * position.y * 0.26;
      gl_Position = p.y < roofAt(p.xz) ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0);`,
      'gl_FragColor = vec4(vec3(0.62, 0.68, 0.74), vShow * (1.0 - abs(vAt.x)) * (1.0 - vAt.y * vAt.y));'),
    layer(SPLASHES, uniforms, `
      float turn = time * 2.6 + seed.y * 7.0, age = fract(turn);
      vec2 spot = fract(seed.xz + floor(turn) * vec2(0.6180, 0.4142)) * 20.0;
      vec3 p = vec3(eye.x + mod(spot.x - eye.x, 20.0) - 10.0, 0.0, eye.z + mod(spot.y - eye.z, 20.0) - 10.0);
      p.y = roofAt(p.xz) + 0.03;
      vShow = p.y < eye.y ? 0.55 * (1.0 - age) * (1.0 - smoothstep(6.0, 10.0, distance(p.xz, eye.xz))) : 0.0;
      p.xz += position.xy * (0.015 + 0.06 * age);
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);`,
      'float r = length(vAt);\ngl_FragColor = vec4(vec3(0.75, 0.8, 0.85), vShow * smoothstep(0.45, 0.8, r) * (1.0 - smoothstep(0.8, 1.0, r)));'),
  )

  const above = new THREE.OrthographicCamera(-COVER / 2, COVER / 2, COVER / 2, -COVER / 2, 0, DEPTH)
  above.up.set(0, 0, -1)
  const depthOnly = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide })
  /** Memotret tinggi atap dari atas, sekali tiap kamera cukup jauh berpindah. */
  function measure(renderer: THREE.WebGLRenderer, scene: THREE.Scene, x: number, z: number) {
    uniforms.center.value.set(x, z)
    above.position.set(x, TOP, z)
    above.lookAt(x, 0, z)
    const before = { target: renderer.getRenderTarget(), shadows: renderer.shadowMap.autoUpdate, background: scene.background }
    object.visible = false
    scene.overrideMaterial = depthOnly
    scene.background = null
    renderer.shadowMap.autoUpdate = false
    renderer.setRenderTarget(map)
    renderer.clear()
    renderer.render(scene, above)
    renderer.setRenderTarget(before.target)
    renderer.shadowMap.autoUpdate = before.shadows
    scene.background = before.background
    scene.overrideMaterial = null
    object.visible = true
  }

  return {
    object,
    set(on) {
      object.visible = on
      uniforms.center.value.setX(Infinity)
    },
    update({ position: { x, y, z } }, dt, renderer, scene) {
      if (!object.visible) return
      uniforms.time.value += dt
      uniforms.eye.value.set(x, y, z)
      const { value: c } = uniforms.center
      if (!(Math.hypot(c.x - x, c.y - z) < STEP)) measure(renderer, scene, x, z)
    },
  }
}

/** Permukaan basah: lebih gelap (`shade`) dan mengilap (`gloss`, pengali kekasaran). */
export function wetness(roads: THREE.MeshStandardMaterial[], shade = 0.6, gloss = 0.25): (on: boolean) => void {
  const dry = roads.map((m) => ({ color: m.color.clone(), roughness: m.roughness }))
  return (on) => roads.forEach((m, i) => {
    m.color.copy(dry[i].color).multiplyScalar(on ? shade : 1)
    m.roughness = dry[i].roughness * (on ? gloss : 1)
  })
}

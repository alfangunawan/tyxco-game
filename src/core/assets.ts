import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'

const BASE = '/assets'
/** Batas terang langit: matahari sudah diwakili lampu, jadi tidak boleh dihitung dua kali. */
const MAX_SKY = 12

/** Coba dua kali; null bila tetap gagal, supaya game tetap jalan dengan pengganti. */
export async function tryLoad<T>(name: string, load: () => Promise<T>): Promise<T | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try { return await load() } catch (error) {
      if (attempt) console.warn(`Aset ${name} gagal dimuat, memakai pengganti.`, error)
    }
  }
  return null
}

export async function loadTexture(path: string, srgb: boolean): Promise<THREE.Texture | null> {
  const texture = await tryLoad(path, () => new THREE.TextureLoader().loadAsync(`${BASE}/${path}`))
  if (!texture) return null
  if (srgb) texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/** Material PBR berulang. UV geometri dianggap dalam meter. */
export async function loadPbr(name: string, metersPerTile: number, fallbackColor: number): Promise<THREE.MeshStandardMaterial> {
  const [diff, nor, arm] = await Promise.all([
    loadTexture(`tekstur/${name}_diff.jpg`, true), loadTexture(`tekstur/${name}_nor.jpg`, false), loadTexture(`tekstur/${name}_arm.jpg`, false),
  ])
  for (const t of [diff, nor, arm]) {
    if (!t) continue
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.setScalar(1 / metersPerTile)
  }
  const material = new THREE.MeshStandardMaterial({ color: diff ? 0xffffff : fallbackColor, map: diff, normalMap: nor, roughness: arm ? 1 : 0.9, roughnessMap: arm, aoMap: arm })
  material.name = name
  return material
}

export interface SkyMap { texture: THREE.Texture; sunAzimuth: number }

/** Langit HDR beserta arah mataharinya (radian pada koordinat u tekstur). */
export async function loadHdr(name: string): Promise<SkyMap | null> {
  const texture = await tryLoad(name, () => new HDRLoader().loadAsync(`${BASE}/langit/${name}.hdr`))
  if (!texture) return null
  const { data, width, height } = texture.image as unknown as { data: Uint16Array; width: number; height: number }
  const limit = THREE.DataUtils.toHalfFloat(MAX_SKY)
  let brightest = -1, column = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      // Bilangan half-float positif berurutan sama dengan bilangan bulatnya.
      if (data[i] > brightest) { brightest = data[i]; column = x }
      for (let c = 0; c < 3; c++) if (data[i + c] > limit) data[i + c] = limit
    }
  }
  texture.mapping = THREE.EquirectangularReflectionMapping
  return { texture, sunAzimuth: (column / width) * Math.PI * 2 }
}

/** Model glTF, atau null bila gagal dimuat. */
export async function loadModel(path: string): Promise<THREE.Group | null> {
  const file = await tryLoad(path, () => new GLTFLoader().loadAsync(`${BASE}/${path}`))
  return file?.scene ?? null
}

import * as THREE from 'three'
import { loadModel } from '../core/assets.ts'
import type { P2 } from '../map/types.ts'
import { plainFurniture } from './sukabirus.ts'

export interface Bangku { group: THREE.Group; solid: P2[]; load(): Promise<void> }

/** Bangku tepi danau: bentuk sederhana dulu, model rincinya menyusul. */
export function createBangku({ pos: [x, z], heading }: { pos: P2; heading: number }, add: (o: THREE.Object3D, parent: THREE.Object3D) => void): Bangku {
  const group = new THREE.Group(), [s, c] = [Math.sin(heading), Math.cos(heading)]
  const fill = (model: THREE.Object3D) => {
    model.traverse((o) => { if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true })
    group.clear()
    add(model, group)
  }
  group.position.set(x, 0, z)
  group.rotation.y = heading
  fill(plainFurniture('bangku'))
  return {
    group,
    solid: ([[-0.62, -0.25], [0.62, -0.25], [0.62, 0.22], [-0.62, 0.22]] as P2[]).map(([a, b]) => [x + a * c + b * s, z - a * s + b * c]),
    async load() { const model = await loadModel('perabot/bangku/model.gltf'); if (model) fill(model.clone()) },
  }
}

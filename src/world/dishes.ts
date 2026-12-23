import * as THREE from 'three'
import type { P2 } from '../map/types.ts'

/** Jarak piring dari badan orang yang duduk (m). */
const REACH = 0.52

/** Gundukan nasi: setengah bola gepeng yang permukaannya berbutir. */
function rice(): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(0.058, 40, 18, 0, Math.PI * 2, 0, Math.PI / 2), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const k = 1 + 0.035 * Math.sin(x * 900 + z * 340) * Math.sin(z * 870 - y * 510) + 0.03 * Math.sin(y * 760 + x * 420)
    p.setXYZ(i, x * k, y * k * 0.62, z * k)
  }
  g.computeVertexNormals()
  return g
}
/** Tumis sayur: helai-helai kecil yang bertumpuk. */
function greens(): THREE.BufferGeometry {
  const g = new THREE.TorusKnotGeometry(0.02, 0.0055, 90, 5, 3, 7)
  g.scale(1, 0.75, 0.45)
  g.rotateX(Math.PI / 2)
  return g
}
const lathe = (points: [number, number][], around = 40) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), around)

/** Satu porsi nasi, telur balado, tempe, sayur, dan es teh di depan setiap kursi. `top`: tinggi permukaan meja. */
export function createDishes(seats: { pos: P2; heading: number }[], top: number): THREE.Group {
  const group = new THREE.Group()
  const mat = (color: number, roughness: number, extra: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, ...extra })
  const glass = { transparent: true, side: THREE.DoubleSide }
  /** [nama, bentuk, bahan, ke kanan, tinggi, ke depan] terhadap tengah piring. */
  const parts: [string, THREE.BufferGeometry, THREE.Material, number, number, number][] = [
    ['piring', lathe([[0, 0.004], [0.06, 0.004], [0.075, 0.008], [0.112, 0.018], [0.115, 0.017], [0.078, 0.003], [0.062, 0], [0, 0]]), mat(0xc3d8c4, 0.25, { side: THREE.DoubleSide }), 0, 0, 0],
    ['nasi', rice(), mat(0xf7f3e6, 0.75), -0.022, 0.005, -0.012],
    ['telur', new THREE.SphereGeometry(0.021, 24, 16).scale(1, 0.92, 1.3), mat(0xa8321a, 0.3, { clearcoat: 0.6 }), 0.05, 0.022, 0.026],
    ['tempe', new THREE.BoxGeometry(0.034, 0.011, 0.05), mat(0x9c6428, 0.7), 0.055, 0.017, -0.035],
    ['sayur', greens(), mat(0x3f6b2a, 0.45), 0.005, 0.017, 0.062],
    ['teh', lathe([[0, 0.006], [0.027, 0.006], [0.031, 0.085], [0, 0.085]], 28), mat(0x7a3206, 0.1, { ...glass, opacity: 0.96 }), 0.165, 0, 0.05],
    ['gelas', lathe([[0, 0], [0.029, 0], [0.035, 0.115], [0.033, 0.115], [0.0275, 0.005]], 28), mat(0xffffff, 0.05, { ...glass, opacity: 0.13, depthWrite: false }), 0.165, 0, 0.05],
  ]
  const matrix = new THREE.Matrix4(), turn = new THREE.Matrix4(), local = new THREE.Vector3()
  for (const [name, geometry, material, right, up, ahead] of parts) {
    const mesh = new THREE.InstancedMesh(geometry, material, seats.length)
    mesh.name = name
    mesh.castShadow = !material.transparent
    mesh.receiveShadow = true
    seats.forEach(({ pos, heading }, i) => {
      // Orang yang menghadap +z punya sisi kanan di -x.
      local.set(-right, up, REACH + ahead).applyMatrix4(turn.makeRotationY(heading))
      mesh.setMatrixAt(i, matrix.copy(turn).setPosition(pos[0] + local.x, top + local.y, pos[1] + local.z))
    })
    mesh.computeBoundingSphere()
    group.add(mesh)
  }
  return group
}

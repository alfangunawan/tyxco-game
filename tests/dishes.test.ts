import * as THREE from 'three'
import { createDishes } from '../src/world/dishes.ts'

test('satu porsi di depan setiap kursi, tepat di atas meja', () => {
  const seats = [{ pos: [2, 3] as [number, number], heading: 0 }, { pos: [2, 4.4] as [number, number], heading: Math.PI }]
  const group = createDishes(seats, 0.8)
  const box = new THREE.Box3().setFromObject(group)
  expect(box.min.y).toBeGreaterThanOrEqual(0.8 - 1e-3)
  expect(box.min.y).toBeLessThan(0.81)
  expect(box.max.y).toBeLessThan(1)
  const matrix = new THREE.Matrix4(), at = new THREE.Vector3()
  const plates = group.getObjectByName('piring') as THREE.InstancedMesh
  expect(plates.count).toBe(2)
  plates.getMatrixAt(0, matrix)
  expect(at.setFromMatrixPosition(matrix).toArray()).toEqual([2, 0.8, 3.52].map((v) => expect.closeTo(v, 2)))
  plates.getMatrixAt(1, matrix)
  expect(at.setFromMatrixPosition(matrix).z).toBeCloseTo(3.88)
})
test('hidangan ringan untuk digambar', () => {
  const group = createDishes(Array.from({ length: 6 }, (_, i) => ({ pos: [i, 0], heading: 0 })), 0.8)
  let triangles = 0
  group.traverse((o) => { if (o instanceof THREE.InstancedMesh) triangles += (o.geometry.index!.count / 3) * o.count })
  expect(triangles).toBeLessThan(40_000)
  expect(group.children.length).toBeLessThanOrEqual(8)
})

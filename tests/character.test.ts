import * as THREE from 'three'
import { smoothHair } from '../src/player/character.ts'

test('normal helai rambut menjauhi pusat rambut, bagian lain tidak berubah', () => {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute([9, 9, 9, 9, 8, 9, 8, 9, 9, 1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1], 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Array(9).fill([0, 1, 0]).flat(), 3))
  g.addGroup(0, 3, 0)
  g.addGroup(3, 6, 1)
  smoothHair(g, 1)
  const n = g.getAttribute('normal')
  expect([n.getX(0), n.getY(0), n.getZ(0)]).toEqual([0, 1, 0])
  expect([n.getX(3), n.getY(3), n.getZ(3)]).toEqual([1, 0, 0])
  expect([n.getX(6), n.getY(6), n.getZ(6)]).toEqual([0, -1, 0])
})

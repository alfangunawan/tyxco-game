import * as THREE from 'three'

const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3()
const dir = new THREE.Vector3(), side = new THREE.Vector3(), knee = new THREE.Vector3()
const turn = new THREE.Quaternion(), world = new THREE.Quaternion(), parent = new THREE.Quaternion()

function aim(bone: THREE.Object3D, from: THREE.Vector3, now: THREE.Vector3, want: THREE.Vector3) {
  turn.setFromUnitVectors(now.clone().sub(from).normalize(), want.clone().sub(from).normalize())
  bone.getWorldQuaternion(world).premultiply(turn)
  bone.quaternion.copy(bone.parent!.getWorldQuaternion(parent).invert().multiply(world))
  bone.updateWorldMatrix(false, true)
}

/**
 * Menekuk dua ruas (lengan atas dan bawah, atau paha dan betis) supaya ujungnya mencapai `target`.
 * `bend` adalah arah siku atau lutut menonjol. Semua dalam koordinat dunia.
 */
export function reach(upper: THREE.Object3D, lower: THREE.Object3D, tip: THREE.Object3D, target: THREE.Vector3, bend: THREE.Vector3) {
  upper.getWorldPosition(a); lower.getWorldPosition(b); tip.getWorldPosition(c)
  const l1 = a.distanceTo(b), l2 = b.distanceTo(c)
  dir.subVectors(target, a)
  const d = THREE.MathUtils.clamp(dir.length(), Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.005)
  dir.normalize()
  side.copy(bend).addScaledVector(dir, -bend.dot(dir)).normalize()
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
  knee.copy(a).addScaledVector(dir, along).addScaledVector(side, Math.sqrt(Math.max(0, l1 * l1 - along * along)))
  const end = a.clone().addScaledVector(dir, d)
  aim(upper, a.clone(), b, knee)
  lower.getWorldPosition(b); tip.getWorldPosition(c)
  aim(lower, b.clone(), c, end)
}

/** Memutar `bone` sehingga `tip` berada searah `direction` (vektor satuan dunia). */
export function point(bone: THREE.Object3D, tip: THREE.Object3D, direction: THREE.Vector3) {
  bone.getWorldPosition(a); tip.getWorldPosition(c)
  aim(bone, a.clone(), c, a.clone().add(direction))
}

const pitch = new THREE.Quaternion()

/** Menekuk tulang ke depan bawah sebesar `angle`, memutari sumbu kiri-kanan badan. */
export function curl(joint: THREE.Object3D, body: THREE.Quaternion, angle: number) {
  side.set(1, 0, 0).applyQuaternion(body)
  pitch.setFromAxisAngle(side, angle)
  joint.getWorldQuaternion(world).premultiply(pitch)
  joint.quaternion.copy(joint.parent!.getWorldQuaternion(parent).invert().multiply(world))
  joint.updateWorldMatrix(false, true)
}

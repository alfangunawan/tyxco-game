import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { loadModel, loadPbr } from '../core/assets.ts'
import { centerOf } from '../map/names.ts'
import { PLACES } from '../map/places.ts'
import type { MapData, P2 } from '../map/types.ts'
import { Collider } from '../player/collision.ts'
import { nearestRoadPoint } from '../player/movement.ts'
import { Kit, sign } from './kit.ts'
import { kosBikes } from './kos.ts'
import { createMotor } from './motor.ts'
import type { LampSpot } from './night.ts'
import { groundOf, walkLine } from './street.ts'
import type { PropKind, Warung, WarungPaint } from './warung.ts'

const REACH = 250
const POLE_GAP = 35
const POLE_HEIGHT = 7.5
/** Jarak pemain saat perabot dan tekstur warung mulai dimuat. */
const LOAD_DISTANCE = 250

const shops = (map: MapData): P2[] =>
  [PLACES.tanjakan, PLACES.wartegDanis].map((id) => centerOf(map.buildings.find((b) => b.id === id)!.ring))
const sukabirus = (map: MapData) => map.roads.filter((r) => r.name === 'Jalan Sukabirus')
const closeTo = (centers: P2[], p: P2, reach: number) => centers.some((c) => Math.hypot(c[0] - p[0], c[1] - p[1]) < reach)

/** Tiang di tepi jalan; `spans` menyambung tiang yang berurutan. */
export function powerLines(map: MapData): { poles: P2[]; spans: [number, number][] } {
  const { solid, onRoad } = groundOf(map), centers = shops(map), poles: P2[] = [], spans: [number, number][] = []
  for (const r of sukabirus(map)) {
    let last = -1
    for (const { pos, dir } of walkLine(r.line, POLE_GAP)) {
      if (!closeTo(centers, pos, REACH)) continue
      // Geser sedikit di sepanjang jalan bila tepinya terhalang.
      search: for (const shift of [0, 3, -3, 6, -6, 9, -9]) {
        for (const side of [1, -1]) {
          const d = side * (r.width / 2 + 0.45), p: P2 = [pos[0] + dir[0] * shift - dir[1] * d, pos[1] + dir[1] * shift + dir[0] * d]
          if (solid.blocked(p, 0.3) || onRoad(p, 0.25) || closeTo(centers, p, 7) || closeTo(poles, p, 12)) continue
          poles.push(p)
          const now = poles.length - 1
          if (last >= 0 && Math.hypot(poles[last][0] - p[0], poles[last][1] - p[1]) < 74) spans.push([last, now])
          last = now
          break search
        }
      }
    }
  }
  return { poles, spans }
}

const ARM = 1.2, ARM_HEIGHT = 6.2
/** Lampu jalan di ujung lengan tiap tiang listrik, menjorok ke arah jalan. */
export function poleLamps(map: MapData): LampSpot[] {
  return powerLines(map).poles.map((p) => {
    const [x, z] = nearestRoadPoint(p, map.roads), d = Math.hypot(x - p[0], z - p[1]) || 1
    return { pos: [p[0] + ((x - p[0]) / d) * ARM, p[1] + ((z - p[1]) / d) * ARM], height: ARM_HEIGHT, power: 55, color: 0xffd9a8 }
  })
}

function createLines({ poles, spans }: ReturnType<typeof powerLines>, lamps: LampSpot[], paint?: THREE.Material): THREE.Group {
  const kit = new Kit(paint), concrete = new THREE.Color(0xa09c94), iron = new THREE.Color(0x4a4d50)
  const facing = poles.map((_, i) => {
    const span = spans.find((s) => s.includes(i))
    return span ? Math.atan2(poles[span[1]][0] - poles[span[0]][0], poles[span[1]][1] - poles[span[0]][1]) : 0
  })
  poles.forEach(([x, z], i) => {
    kit.painted(kit.tube(x, z, 0.17, 0, POLE_HEIGHT, {}, 0.11), concrete)
    kit.painted(kit.disc(x, z, 0, 0.11, POLE_HEIGHT), concrete)
    for (const y of [POLE_HEIGHT - 0.5, POLE_HEIGHT - 1.2]) kit.painted(kit.block(x, y, z, 1.5, 0.09, 0.09, facing[i]), iron)
    const [lx, lz] = lamps[i].pos, turn = Math.atan2(lx - x, lz - z)
    kit.painted(kit.bar(new THREE.Vector3(x, ARM_HEIGHT - 0.35, z), new THREE.Vector3(lx, ARM_HEIGHT + 0.1, lz), 0.025, 8), iron)
    kit.painted(kit.block(lx, ARM_HEIGHT + 0.09, lz, 0.17, 0.09, 0.5, turn), iron)
    if (i % 3 === 0) {
      kit.painted(kit.block(x, 3.4, z + 0.24, 0.42, 0.6, 0.24), iron)
      kit.painted(new THREE.TorusGeometry(0.28, 0.035, 8, 28).rotateY(facing[i]).translate(x + 0.2, 5.3, z), new THREE.Color(0x161616))
    }
  })
  const cables: THREE.BufferGeometry[] = []
  spans.forEach(([a, b], n) => {
    const [ax, az] = poles[a], [bx, bz] = poles[b], turn = Math.atan2(bx - ax, bz - az)
    // Tiap kabel punya letak dan kendur sendiri supaya tampak semrawut.
    for (let k = 0; k < 8; k++) {
      const offset = k < 4 ? (k - 1.5) * 0.45 : ((k * 37 + n * 11) % 10) / 14 - 0.35
      const y = k < 4 ? POLE_HEIGHT - 0.42 - (k % 2) * 0.7 : 5.9 - (k - 4) * 0.24
      const sag = 0.45 + ((k * 13 + n * 7) % 9) * 0.11, dx = Math.cos(turn) * offset, dz = -Math.sin(turn) * offset
      const points = Array.from({ length: 13 }, (_, i) => {
        const t = i / 12
        return new THREE.Vector3(ax + (bx - ax) * t + dx, y - sag * 4 * t * (1 - t), az + (bz - az) * t + dz)
      })
      cables.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 16, k > 5 ? 0.022 : 0.012, 5))
    }
  })
  const group = kit.build()
  if (cables.length) group.add(new THREE.Mesh(mergeGeometries(cables), new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.8 })))
  return group
}

interface Parked { pos: P2; heading: number; y: number }

const BIKE_DETAIL = 40, BIKE_FAR = 180

/** Motor parkir: satu bentuk, warna bodi berbeda-beda. Bagian kecil hanya digambar dari dekat. */
function createParked(list: Parked[]) {
  const group = new THREE.Group(), { object } = createMotor(0xffffff), up = new THREE.Vector3(0, 1, 0)
  object.updateMatrixWorld(true)
  const places = list.map(({ pos, heading, y }) => new THREE.Matrix4().compose(
    new THREE.Vector3(pos[0], y, pos[1]), new THREE.Quaternion().setFromAxisAngle(up, heading), new THREE.Vector3(1, 1, 1)))
  const colors = [0x15161a, 0xb8bcc2, 0x1f3f7a, 0x8c1518, 0xe6e6e2, 0x4a4d50].map((c) => new THREE.Color(c)), matrix = new THREE.Matrix4()
  const parts: { mesh: THREE.InstancedMesh; local: THREE.Matrix4; body: boolean; reach: number }[] = []
  object.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return
    const mesh = new THREE.InstancedMesh(o.geometry, o.material, list.length)
    o.geometry.computeBoundingBox()
    const size = o.geometry.boundingBox!.getSize(new THREE.Vector3()), large = Math.max(size.x, size.y, size.z) > 0.5
    mesh.castShadow = large
    mesh.receiveShadow = true
    mesh.frustumCulled = false
    parts.push({ mesh, local: o.matrixWorld.clone(), reach: large ? BIKE_FAR : BIKE_DETAIL, body: o.material instanceof THREE.MeshPhysicalMaterial && o.material.color.getHex() === 0xffffff })
    group.add(mesh)
  })
  const last = new THREE.Vector3(Infinity, 0, 0)
  return {
    group,
    update(eye: THREE.Vector3) {
      if (last.distanceToSquared(eye) < 4) return
      last.copy(eye)
      for (const { mesh, local, body, reach } of parts) {
        let n = 0
        list.forEach(({ pos }, i) => {
          if (Math.hypot(pos[0] - eye.x, pos[1] - eye.z) > reach) return
          mesh.setMatrixAt(n, matrix.multiplyMatrices(places[i], local))
          if (body) mesh.setColorAt(n, colors[i % colors.length])
          n++
        })
        mesh.count = n
        mesh.visible = n > 0
        mesh.instanceMatrix.needsUpdate = true
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      }
    },
  }
}

/** Warung kelontong polos di timur Warteg Danis. */
const KELONTONG = 405081592
function createKelontong(map: MapData, paint?: THREE.Material, tin?: THREE.Material): THREE.Group {
  const b = map.buildings.find((x) => x.id === KELONTONG)
  if (!b) return new THREE.Group()
  const [r, l] = [...b.ring].sort((p, q) => q[1] - p[1]).slice(0, 2).sort((p, q) => q[0] - p[0])
  const width = Math.hypot(r[0] - l[0], r[1] - l[1]), kit = new Kit(paint), roof = new Kit(tin)
  const color = (c: number) => new THREE.Color(c)
  kit.painted(kit.block(0, 1.25, 0.03, width - 1.2, 2.1, 0.06), color(0x2b2623))
  for (const y of [0.55, 1, 1.45, 1.9]) {
    kit.painted(kit.block(0, y, 0.2, width - 1.3, 0.04, 0.34), color(0x8a6a48))
    for (let k = 0; k < 24; k++) {
      const h = 0.16 + ((k * 7 + y * 10) % 5) * 0.035, tint = new THREE.Color().setHSL(((k * 47 + y * 130) % 100) / 100, 0.55, 0.42)
      kit.painted(kit.block(-width / 2 + 0.85 + k * ((width - 1.7) / 23), y + 0.02 + h / 2, 0.2, 0.15, h, 0.2), tint)
    }
  }
  kit.painted(kit.block(0, 0.42, 0.42, width - 1.2, 0.84, 0.1), color(0x3f6f8a))
  roof.painted(roof.block(0, 0, 0, width, 0.05, 1.5).rotateX(0.22).translate(0, 2.65, 0.7), color(tin ? 0xffffff : 0x8f8a84))
  const group = new THREE.Group()
  group.add(...kit.build().children, ...roof.build().children)
  const board = sign('Warung Kelontong', 2.8, 0.4, { board: '#f1efe9', ink: '#24506b' })
  if (board) { board.position.set(0, 2.62, 1.46); group.add(board) }
  group.rotation.y = Math.atan2(-(r[1] - l[1]), r[0] - l[0])
  group.position.set((l[0] + r[0]) / 2, 0, (l[1] + r[1]) / 2)
  return group
}

export interface Sukabirus {
  group: THREE.Group
  solids: P2[][]
  update(eye: THREE.Vector3): void
  /** Benar bila perabot sudah berada di tempatnya. */
  readonly furnished: boolean
}

const box = ([x, z]: P2, heading: number, w: number, l: number): P2[] =>
  ([[-w, -l], [w, -l], [w, l], [-w, l]] as P2[]).map(([u, v]) => [x + Math.cos(heading) * u + Math.sin(heading) * v, z - Math.sin(heading) * u + Math.cos(heading) * v])

/** Suasana jalan di sekitar kedua warung, beserta perabot dan tekstur yang dimuat saat didekati. */
export function createSukabirus(map: MapData, warungs: Warung[], paint: Required<Omit<WarungPaint, 'tiles'>>, stone: THREE.Material | undefined, addToWorld: (o: THREE.Object3D) => void): Sukabirus {
  const group = new THREE.Group(), lines = powerLines(map), { solid, onRoad } = groundOf(map), centers = shops(map)
  const parked: Parked[] = []
  const plots = new Collider(warungs.map((w) => w.plot))
  const [tanjakan, warteg] = warungs
  const beside = (w: Warung, x: number, z: number): P2 => {
    const { position: o, rotation: { y } } = w.group
    return [o.x + Math.cos(y) * x + Math.sin(y) * z, o.z - Math.sin(y) * x + Math.cos(y) * z]
  }
  for (const x of [-5.4, -4.5, -3.6, 4.4, 5.3]) parked.push({ pos: beside(tanjakan, x, -1.45), heading: tanjakan.group.rotation.y + Math.PI, y: 0.5 })
  for (const x of [3.6, 4.6]) {
    const pos = beside(warteg, x, 1)
    if (!solid.blocked(pos, 0.9) && !onRoad(pos, 0.7)) parked.push({ pos, heading: warteg.group.rotation.y + Math.PI, y: 0 })
  }
  for (const r of sukabirus(map)) {
    for (const { pos, dir } of walkLine(r.line, 13)) {
      if (!closeTo(centers, pos, 110) || parked.length > 20) continue
      for (const side of [1, -1]) {
        const d = side * (r.width / 2 + 0.6), p: P2 = [pos[0] - dir[1] * d, pos[1] + dir[0] * d]
        if (solid.blocked(p, 1) || onRoad(p, 0.35) || plots.blocked(p, 1.5) || closeTo(lines.poles, p, 1.6)) continue
        parked.push({ pos: p, heading: Math.atan2(dir[0], dir[1]) + 0.12, y: 0 })
        break
      }
    }
  }
  const kos = map.buildings.find((b) => b.id === PLACES.kos)
  if (kos) parked.push(...kosBikes(kos))
  const bikes = createParked(parked)
  group.add(createLines(lines, poleLamps(map), stone), bikes.group, createKelontong(map, paint.wall, paint.tin))

  let asked = false, furnished = false
  const furnish = async () => {
    void dress(paint.tin, 'corrugated_iron_02', 2, true)
    void dress(paint.floor, 'floor_tiles_06', 1.6, true)
    void dress(paint.wall, 'painted_plaster_wall', 2, false)
    const models: Record<PropKind, THREE.Object3D> = {
      bangku: (await loadModel('perabot/bangku/model.gltf')) ?? plainFurniture('bangku'),
      meja: (await loadModel('perabot/meja/model.gltf')) ?? plainFurniture('meja'),
    }
    const stand = new THREE.Group()
    for (const w of warungs) {
      for (const { kind, x, y, z, turn } of w.props) {
        const [px, pz] = beside(w, x, z), item = models[kind].clone()
        item.position.set(px, y, pz)
        item.rotation.y = w.group.rotation.y + turn
        item.traverse((o) => { if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true })
        stand.add(item)
      }
    }
    addToWorld(stand)
    furnished = true
  }
  return {
    group,
    solids: [...parked.map((p) => box(p.pos, p.heading, 0.32, 0.92)), ...lines.poles.map((p) => box(p, 0, 0.17, 0.17))],
    update(eye) {
      const near = Math.min(...centers.map(([x, z]) => Math.hypot(x - eye.x, z - eye.z)))
      bikes.update(eye)
      if (asked || near > LOAD_DISTANCE) return
      asked = true
      void furnish()
    },
    get furnished() { return furnished },
  }
}

/** Memasang tekstur pada material yang sudah dipakai. Dinding cukup teksturnya timbul, warnanya dari cat. */
async function dress(material: THREE.Material, name: string, meters: number, colored: boolean) {
  const loaded = await loadPbr(name, meters, 0xffffff), target = material as THREE.MeshStandardMaterial
  if (!loaded.normalMap) return
  if (colored && loaded.map) { target.map = loaded.map; target.color.set(0xffffff) }
  target.normalMap = loaded.normalMap
  target.roughnessMap = loaded.roughnessMap
  target.roughness = 1
  target.needsUpdate = true
}

export function plainFurniture(kind: PropKind): THREE.Object3D {
  const kit = new Kit(), wood = new THREE.Color(0x7a5233)
  if (kind === 'bangku') {
    kit.painted(kit.block(0, 0.44, 0, 1.16, 0.04, 0.36), wood)
    kit.painted(kit.block(0, 0.72, -0.2, 1.16, 0.26, 0.03), wood)
    for (const x of [-0.5, 0.5]) for (const z of [-0.18, 0.15]) kit.painted(kit.block(x, 0.22, z, 0.05, 0.44, 0.05), wood)
  } else {
    kit.painted(kit.block(0, 0.78, 0, 1.13, 0.04, 0.7), wood)
    for (const x of [-0.5, 0.5]) for (const z of [-0.29, 0.29]) kit.painted(kit.block(x, 0.38, z, 0.06, 0.76, 0.06), wood)
  }
  return kit.build()
}

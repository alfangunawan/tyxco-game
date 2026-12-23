import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

/*
 * Toga wisuda yang diukur dari badan pemakainya. Jubahnya deretan cincin yang disusun ulang setiap frame:
 * badan atas mengikuti tulang punggung, sedangkan bagian bawah selalu membungkus kedua kaki sekaligus,
 * jadi tetap jatuh wajar saat berdiri, berjalan, maupun duduk. Kulit yang tertutup jubah tidak digambar.
 */
export type Side = 'kiri' | 'kanan'
export interface Toga {
  on: boolean
  readonly robe: THREE.Mesh
  readonly cap: THREE.Object3D
  /** `part`: 0 masih di sisi seberang, 1 sudah di sisi itu. */
  tassel(side: Side, part?: number): void
  /** Menyusun ulang jubah menurut pose sekarang. */
  update(): void
}

const COLS = 60, ARM_COLS = 24
/** Kelonggaran jubah dari badan (m). */
const EASE = 0.03
/** Ujung bawah jubah: 1 di lutut, 2 di pergelangan kaki. */
const HEM = 1.72
const TORSO_RINGS = 13, SKIRT_RINGS = 15, ARM_RINGS = 11
/** Lengan jubah berakhir di sini; 1 di siku, 2 di pergelangan tangan. */
const CUFF = 1.8
/** Penutup pangkal lengan: letak dan lebar cincinnya; tanpa ini bahunya berlubang saat lengan terangkat. */
const LID = [[-0.18, 0.1], [-0.16, 0.7]]
/** Tepi atas jubah di atas pangkal leher. */
const NECK = 0.03
const SIDES = ['L', 'R'] as const
const CM = 100

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

interface Point { p: THREE.Vector3; bones: [number, number][]; part: 'badan' | 'lengan' | 'kaki' | 'kepala'; side: 0 | 1; hair: boolean }
interface Shape {
  bones: { name: string; index: number }[]
  /** Titik cincin badan atas dalam pose awal, dengan bobot tulangnya. */
  torso: { p: THREE.Vector3; bones: [number, number][] }[]
  hipDrop: number
  leg: number[]
  arm: number[]
  body: THREE.BufferGeometry
  cap: { geometry: THREE.BufferGeometry; tassel: THREE.BufferGeometry; edge: number; top: number; z: number }
}

const partOf = (name: string): Point['part'] => (/(UpperArm|Forearm|Hand|Finger)/.test(name) ? 'lengan' : /(Thigh|Calf|Foot|Toe)/.test(name) ? 'kaki' : /(Pelvis|Spine|Neck|Clavicle)|^Bip01$/.test(name) ? 'badan' : 'kepala')

/** Titik-titik badan dalam meter pada pose awal; y ke atas, x ke kiri orangnya, z ke depan. */
function measure(skin: THREE.SkinnedMesh): Point[] {
  const { geometry: g, skeleton } = skin, position = g.getAttribute('position'), index = g.getAttribute('skinIndex'), weight = g.getAttribute('skinWeight')
  const materials = [skin.material].flat(), hairy = new Uint8Array(position.count)
  for (const group of g.groups) {
    const m = materials[group.materialIndex ?? 0]
    if (/opacity/.test(m.name) || m.alphaTest > 0) for (let k = group.start; k < group.start + group.count; k++) hairy[g.index ? g.index.getX(k) : k] = 1
  }
  return Array.from({ length: position.count }, (_, i) => {
    const bones = [0, 1, 2, 3].map((k): [number, number] => [index.getComponent(i, k), weight.getComponent(i, k)]).filter(([, w]) => w > 0).sort((a, b) => b[1] - a[1])
    const name = skeleton.bones[bones[0]?.[0] ?? 0].name
    return { p: new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(skin.bindMatrix).divideScalar(CM), bones, part: partOf(name), side: /_R_/.test(name) ? 1 : 0, hair: hairy[i] === 1 }
  })
}

/** Titik tambahan di sepanjang sisi segitiga yang panjang; baju polos sering hanya punya sedikit titik di perut. */
function densify(skin: THREE.SkinnedMesh, points: Point[], wanted: (p: Point) => boolean): Point[] {
  const { index } = skin.geometry, read = (k: number) => points[index ? index.getX(k) : k], extra: Point[] = [], count = index?.count ?? points.length
  for (let k = 0; k < count; k += 3) for (const [a, b] of [[k, k + 1], [k + 1, k + 2], [k + 2, k]].map(([i, j]) => [read(i), read(j)])) {
    const n = Math.ceil(a.p.distanceTo(b.p) / 0.015)
    if (n < 2 || !wanted(a) || !wanted(b)) continue
    for (let i = 1; i < n; i++) extra.push({ ...a, p: a.p.clone().lerp(b.p, i / n), bones: [...a.bones.map(([x, w]): [number, number] => [x, w * (1 - i / n)]), ...b.bones.map(([x, w]): [number, number] => [x, (w * i) / n])] })
  }
  return [...points.filter(wanted), ...extra]
}

/** Jari-jari cincin per sudut: titik terluar di dekatnya, celahnya diisi, lalu dihaluskan. */
function ring(points: [number, number][]): number[] {
  const raw = Array<number>(COLS).fill(0)
  for (const [x, z] of points) {
    const at = ((Math.atan2(x, z) / (Math.PI * 2)) * COLS + COLS) % COLS, r = Math.hypot(x, z)
    for (const k of [-1, 0, 1, 2]) { const c = (Math.floor(at) + k + COLS) % COLS; raw[c] = Math.max(raw[c], r) }
  }
  const filled = raw.map((r, c) => {
    if (r) return r
    let a = 1, b = 1
    while (a < COLS && !raw[(c - a + COLS) % COLS]) a++
    while (b < COLS && !raw[(c + b) % COLS]) b++
    return (raw[(c - a + COLS) % COLS] * b + raw[(c + b) % COLS] * a) / (a + b)
  })
  return filled.map((_, c) => { let sum = 0; for (let k = -2; k <= 2; k++) sum += filled[(c + k + COLS) % COLS]; return Math.max(sum / 5, filled[c] * 0.97) })
}

/** Jarak terjauh titik dari sumbu tulang a-b-c, per bagian sepanjang sumbunya (0 sampai 2). */
function along(points: THREE.Vector3[], a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, rings: number, from: number, to: number): number[] {
  const out = Array<number>(rings).fill(0), d = new THREE.Vector3(), q = new THREE.Vector3()
  for (const p of points) for (const [k, s, e] of [[0, a, b], [1, b, c]] as const) {
    d.subVectors(e, s)
    const t = q.subVectors(p, s).dot(d) / d.lengthSq()
    if (t < (k ? 0 : -0.3) || t > (k ? 1.1 : 1)) continue
    const r = q.addScaledVector(d, -t).length(), at = ((k + t - from) / (to - from)) * (rings - 1)
    for (const i of [Math.floor(at), Math.ceil(at)]) if (i >= 0 && i < rings) out[i] = Math.max(out[i], r)
  }
  for (let i = 1; i < rings; i++) if (!out[i]) out[i] = out[i - 1]
  return out
}

function buildShape(skin: THREE.SkinnedMesh): Shape {
  const points = measure(skin), { skeleton } = skin
  const index = (name: string) => skeleton.bones.findIndex((b) => b.name === `Bip01_${name}`)
  const at = (name: string) => new THREE.Vector3().setFromMatrixPosition(skeleton.boneInverses[index(name)].clone().invert()).divideScalar(CM)
  const trunk = densify(skin, points, (p) => !p.hair && (p.part === 'badan' || p.part === 'kaki') && p.p.y > 0.6), neck = at('Neck'), hip = at('L_Thigh')

  // --- Badan atas ---
  const top = neck.y + NECK, bottom = hip.y - 0.01, torso: Shape['torso'] = []
  let above: number[] | null = null
  for (let i = 0; i < TORSO_RINGS; i++) {
    // Cincin lebih rapat di bahu, tempat bentuknya paling cepat berubah.
    const y = top + (bottom - top) * (i / (TORSO_RINGS - 1)) ** 1.35, band = trunk.filter((p) => Math.abs(p.p.y - y) < 0.022)
    const zs = band.map((p) => p.p.z), cz = (Math.min(...zs) + Math.max(...zs)) / 2
    const ease = EASE * smooth(0, 2, i) + 0.006 + 0.012 * smooth(5, 12, i)
    let r = ring(band.map((p) => [p.p.x, p.p.z - cz])).map((v) => v + ease)
    // Kain jatuh dari dada dan bahu, tidak masuk lagi ke pinggang.
    const wide = above, hang = i > 3 && wide
    if (hang) r = r.map((v, c) => Math.max(v, wide[c] * 0.985))
    above = r
    r.forEach((v, c) => {
      const a = (c / COLS) * Math.PI * 2, p = new THREE.Vector3(Math.sin(a) * v, y, cz + Math.cos(a) * v)
      // Bobot tulang diambil dari beberapa titik kulit terdekat.
      const near = band.map((b) => ({ b, d: b.p.distanceToSquared(p) })).sort((m, n) => m.d - n.d).slice(0, 12), sum = new Map<number, number>()
      for (const { b, d } of near) for (const [bone, w] of b.bones) sum.set(bone, (sum.get(bone) ?? 0) + w / (d + 1e-4))
      const best = [...sum].sort((m, n) => n[1] - m[1]).slice(0, 5), all = best.reduce((s, [, w]) => s + w, 0)
      torso.push({ p, bones: best.map(([bone, w]) => [bone, w / all]) })
    })
  }
  // Paha tidak boleh menarik ujung bawah badan atas; bagian itu milik cincin kaki.
  const pelvis = index('Pelvis')
  for (const t of torso) {
    const kept = new Map<number, number>()
    for (const [bone, w] of t.bones) { const to = partOf(skeleton.bones[bone].name) === 'kaki' ? pelvis : bone; kept.set(to, (kept.get(to) ?? 0) + w) }
    t.bones = [...kept]
  }

  // --- Kaki dan lengan ---
  const both = (part: Point['part'], names: [string, string, string], rings: number, from: number, to: number) => {
    const lists = SIDES.map((s, side) => along(densify(skin, points, (p) => !p.hair && p.part === part && p.side === side).map((p) => p.p), at(`${s}_${names[0]}`), at(`${s}_${names[1]}`), at(`${s}_${names[2]}`), rings, from, to))
    return lists[0].map((r, i) => Math.max(r, lists[1][i]))
  }
  const leg = both('kaki', ['Thigh', 'Calf', 'Foot'], SKIRT_RINGS, 0, HEM), arm = both('lengan', ['UpperArm', 'Forearm', 'Hand'], ARM_RINGS, -0.12, CUFF)
  for (let i = 1; i < leg.length; i++) leg[i] = Math.max(leg[i], leg[i - 1] * 0.93)
  for (let i = 1; i < arm.length; i++) arm[i] = Math.max(arm[i], arm[i - 1] * 0.9)

  return { bones: skeleton.bones.map((b, i) => ({ name: b.name, index: i })), torso, hipDrop: hip.distanceTo(at('L_Calf')), leg, arm, body: uncovered(skin, points, at), cap: buildCap(points) }
}

/** Badan tanpa segitiga yang seluruhnya tertutup jubah. */
function uncovered(skin: THREE.SkinnedMesh, points: Point[], at: (name: string) => THREE.Vector3): THREE.BufferGeometry {
  const { geometry: g } = skin, neck = at('Neck').y + NECK - 0.03, q = new THREE.Vector3(), d = new THREE.Vector3()
  const limb = SIDES.map((s) => ({ knee: at(`${s}_Calf`), ankle: at(`${s}_Foot`), elbow: at(`${s}_Forearm`), wrist: at(`${s}_Hand`) }))
  const past = (p: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3) => 1 + q.subVectors(p, a).dot(d.subVectors(b, a)) / d.lengthSq()
  const covered = points.map(({ p, part, side, hair }) => {
    if (hair) return false
    const { knee, ankle, elbow, wrist } = limb[side]
    return part === 'badan' ? p.y < neck : part === 'kaki' ? past(p, knee, ankle) < HEM - 0.22 : part === 'lengan' ? past(p, elbow, wrist) < CUFF - 0.3 : false
  })
  const out = new THREE.BufferGeometry(), index: number[] = []
  for (const [name, attribute] of Object.entries(g.attributes)) out.setAttribute(name, attribute)
  const read = (k: number) => (g.index ? g.index.getX(k) : k), all = g.index?.count ?? g.getAttribute('position').count
  for (const group of g.groups.length ? g.groups : [{ start: 0, count: all, materialIndex: 0 }]) {
    const start = index.length
    for (let k = group.start; k < group.start + group.count; k += 3) {
      const t = [read(k), read(k + 1), read(k + 2)]
      if (!t.every((i) => covered[i])) index.push(...t)
    }
    out.addGroup(start, index.length - start, group.materialIndex)
  }
  out.setIndex(index)
  return out
}

const BLACK = new THREE.Color(0x131318), GOLD = new THREE.Color(0xd9a92e)
const tinted = (g: THREE.BufferGeometry, color: THREE.Color) => {
  const n = g.getAttribute('position').count
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => color.toArray()).flat(), 3))
  const plain = g.index ? g.toNonIndexed() : g
  for (const name of Object.keys(plain.attributes)) if (!['position', 'normal', 'color'].includes(name)) plain.deleteAttribute(name)
  return plain
}

/** Topi segi lima, pas di kepala yang diukur bersama rambut atau kerudungnya. */
function buildCap(points: Point[]): Shape['cap'] {
  const head = points.filter((p) => p.part === 'kepala'), high = Math.max(...head.map((p) => p.p.y)), low = high - 0.095
  const crown = head.filter((p) => p.p.y > low), zs = crown.map((p) => p.p.z), cz = (Math.min(...zs) + Math.max(...zs)) / 2
  const rx = Math.max(...crown.map((p) => Math.abs(p.p.x))) + 0.007, rz = (Math.max(...zs) - Math.min(...zs)) / 2 + 0.007, top = high + 0.012
  const skull = new THREE.CylinderGeometry(0.93, 1, top - low, 48, 1, true).scale(rx, 1, rz).translate(0, (top + low) / 2, cz)
  const band = new THREE.TorusGeometry(1, 0.03, 8, 48).rotateX(Math.PI / 2).scale(rx, 0.12, rz).translate(0, low, cz)
  const R = 0.158, board = new THREE.Shape()
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; board[k ? 'lineTo' : 'moveTo'](Math.sin(a) * R, Math.cos(a) * R) }
  board.closePath()
  // Satu sudutnya menghadap ke depan.
  const flat = new THREE.ExtrudeGeometry(board, { depth: 0.007, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2 }).rotateX(Math.PI / 2).translate(0, top + 0.012, cz)
  const button = new THREE.SphereGeometry(0.011, 16, 8).scale(1, 0.5, 1).translate(0, top + 0.017, cz)
  // Kuncir digambar menghadap x positif dari tengah papan, lalu diputar ke kiri atau kanan.
  const edge = R * 0.86, cord = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.006, 0], [edge * 0.5, 0.0045, 0.002], [edge - 0.004, 0.005, 0], [edge + 0.004, -0.004, 0], [edge + 0.005, -0.06, 0]].map((v) => new THREE.Vector3(...v as [number, number, number]))), 24, 0.0022, 6)
  const knot = new THREE.SphereGeometry(0.0075, 12, 8).translate(edge + 0.005, -0.062, 0), strands: THREE.BufferGeometry[] = []
  for (let k = 0; k < 14; k++) {
    const a = k * 2.4, r = 0.0062 * Math.sqrt((k + 0.5) / 14)
    strands.push(new THREE.CylinderGeometry(0.0021, 0.0017, 0.085, 5).translate(edge + 0.005 + Math.cos(a) * r, -0.108, Math.sin(a) * r))
  }
  return { geometry: mergeGeometries([skull, band, flat, button].map((g) => tinted(g, BLACK))), tassel: mergeGeometries([cord, knot, ...strands].map((g) => tinted(g, GOLD))), edge, top: top + 0.013, z: cz }
}

/** Corak jubah: hitam, lis merah tua bertepi emas di belahan depan dan kerah, serta ujung lengan. */
function pattern(): THREE.DataTexture {
  const W = 1024, H = 1024, data = new Uint8Array(W * H * 4), black = [19, 19, 24], red = [112, 14, 22], gold = [196, 150, 52]
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = y / H, front = Math.min(x, W - x) / W
    let color = black
    if (v < 0.75) {
      // Kerah lebar di bahu menyempit menjadi dua lis sejajar di depan.
      const t = v / 0.75, edge = 0.052 + 0.5 * Math.max(0, 1 - t / 0.13) ** 1.6
      if (front > 0.0045 && front < edge) color = front > edge - 0.006 || t > 0.995 ? gold : red
    } else if (v > 0.965) color = v < 0.972 ? gold : red
    data.set([...color, 255], (y * W + x) * 4)
  }
  const map = new THREE.DataTexture(data, W, H)
  map.colorSpace = THREE.SRGBColorSpace
  map.magFilter = THREE.LinearFilter
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 8
  map.needsUpdate = true
  return map
}

let cloth: { robe: THREE.MeshStandardMaterial; cap: THREE.MeshStandardMaterial; tassel: THREE.MeshStandardMaterial } | null = null
const materials = () => cloth ??= {
  robe: new THREE.MeshStandardMaterial({ map: pattern(), roughness: 0.72, side: THREE.DoubleSide }),
  cap: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }),
  tassel: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }),
}

const shapes = new Map<string, Shape>()
/** Satu bidang cincin di dalam geometri jubah. */
interface Patch { start: number; rings: number; cols: number }

/** Memakaikan toga ke karakter. `object` induk `model`; karakter bernama sama berbagi hasil pengukuran. */
export function createToga(name: string, model: THREE.Object3D, object: THREE.Object3D): Toga | null {
  let skin: THREE.SkinnedMesh | null = null
  model.traverse((o) => { if (o instanceof THREE.SkinnedMesh) skin ??= o })
  if (!skin) return null
  const body: THREE.SkinnedMesh = skin, { skeleton } = body
  if (!shapes.has(name)) shapes.set(name, buildShape(body))
  const shape = shapes.get(name)!, bare = body.geometry

  // --- Geometri: satu bidang badan, dan satu untuk tiap lengan ---
  const patches: Patch[] = [{ start: 0, rings: TORSO_RINGS + SKIRT_RINGS - 1, cols: COLS }]
  for (const _ of SIDES) { const last = patches.at(-1)!; patches.push({ start: last.start + last.rings * (last.cols + 1), rings: LID.length + ARM_RINGS, cols: ARM_COLS }) }
  const end = patches.at(-1)!, count = end.start + end.rings * (end.cols + 1)
  const position = new Float32Array(count * 3), normal = new Float32Array(count * 3), uv = new Float32Array(count * 2), index: number[] = []
  patches.forEach(({ start, rings, cols }, k) => {
    for (let r = 0; r < rings; r++) for (let c = 0; c <= cols; c++) {
      const i = start + r * (cols + 1) + c
      uv.set([c / cols, k ? 0.76 + (r / (rings - 1)) * 0.235 : (r / (rings - 1)) * 0.745], i * 2)
      if (r && c) index.push(i - cols - 2, i - 1, i - cols - 1, i - cols - 1, i - 1, i)
    }
  })
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3).setUsage(THREE.DynamicDrawUsage))
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3).setUsage(THREE.DynamicDrawUsage))
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  geometry.setIndex(index)
  const robe = new THREE.Mesh(geometry, materials().robe)
  robe.name = 'jubah'
  robe.castShadow = robe.receiveShadow = true
  robe.frustumCulled = false

  // --- Topi, ikut tulang kepala ---
  const headIndex = skeleton.bones.findIndex((b) => b.name === 'Bip01_Head'), cap = new THREE.Group(), hat = new THREE.Mesh(shape.cap.geometry, materials().cap), tuft = new THREE.Mesh(shape.cap.tassel, materials().tassel)
  hat.castShadow = hat.receiveShadow = tuft.castShadow = true
  tuft.position.set(0, shape.cap.top, shape.cap.z)
  cap.name = 'topi'
  cap.add(hat, tuft)
  cap.matrixAutoUpdate = false
  cap.matrix.multiplyMatrices(skeleton.boneInverses[headIndex], new THREE.Matrix4().makeScale(CM, CM, CM))

  // --- Pose ---
  const used = [...new Set(shape.torso.flatMap((t) => t.bones.map(([b]) => b)))], moves = new Map(used.map((b) => [b, new THREE.Matrix4()]))
  const boneOf = (n: string) => skeleton.bones[shape.bones.find((b) => b.name === `Bip01_${n}`)!.index]
  const legs = SIDES.map((s) => ['Thigh', 'Calf', 'Foot'].map((n) => boneOf(`${s}_${n}`))), arms = SIDES.map((s) => ['UpperArm', 'Forearm', 'Hand'].map((n) => boneOf(`${s}_${n}`)))
  const joints = Array.from({ length: 4 }, () => [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()])
  const inverse = new THREE.Matrix4(), turned = new THREE.Matrix4(), hips = Array.from({ length: COLS }, () => new THREE.Vector3())
  const v = new THREE.Vector3(), q = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), axis = new THREE.Vector3(), side = new THREE.Vector3(), front = new THREE.Vector3(), center = new THREE.Vector3()
  const down = new THREE.Vector3(), before = new THREE.Vector3()
  /** Titik di sepanjang sendi (0 sampai 2) dan arahnya, yang berbelok halus di sendi tengah. */
  const path = ([p0, p1, p2]: THREE.Vector3[], t: number, at: THREE.Vector3, way: THREE.Vector3) => {
    if (t <= 1) at.lerpVectors(p0, p1, t)
    else at.lerpVectors(p1, p2, t - 1)
    a.subVectors(p1, p0).normalize()
    b.subVectors(p2, p1).normalize()
    way.lerpVectors(a, b, smooth(0.72, 1.28, t)).normalize()
  }
  const put = (patch: Patch, r: number, c: number, p: THREE.Vector3) => {
    p.toArray(position, (patch.start + r * (patch.cols + 1) + c) * 3)
    if (!c) p.toArray(position, (patch.start + r * (patch.cols + 1) + patch.cols) * 3)
  }
  const bend = (patch: Patch) => {
    const { start, rings, cols } = patch, w = cols + 1
    for (let r = 0; r < rings; r++) for (let c = 0; c < cols; c++) {
      const i = start + r * w + c, up = r ? i - w : i, low = r < rings - 1 ? i + w : i, next = i + 1, prev = c ? i - 1 : i + cols - 1
      a.set(position[next * 3] - position[prev * 3], position[next * 3 + 1] - position[prev * 3 + 1], position[next * 3 + 2] - position[prev * 3 + 2])
      b.set(position[low * 3] - position[up * 3], position[low * 3 + 1] - position[up * 3 + 1], position[low * 3 + 2] - position[up * 3 + 2])
      b.cross(a).normalize().toArray(normal, i * 3)
      if (!c) b.toArray(normal, (i + cols) * 3)
    }
  }

  const update = () => {
    object.updateWorldMatrix(true, true)
    inverse.copy(object.matrixWorld).invert()
    for (const [bone, m] of moves) m.multiplyMatrices(inverse, skeleton.bones[bone].matrixWorld).multiply(skeleton.boneInverses[bone]).multiply(turned.makeScale(CM, CM, CM))
    ;[...legs, ...arms].forEach((list, k) => list.forEach((bone, i) => joints[k][i].setFromMatrixPosition(bone.matrixWorld).applyMatrix4(inverse)))
    const [trunk, ...sleeves] = patches

    shape.torso.forEach(({ p, bones }, i) => {
      const r = Math.floor(i / COLS), c = i % COLS
      v.set(0, 0, 0)
      for (const [bone, w] of bones) v.addScaledVector(q.copy(p).applyMatrix4(moves.get(bone)!), w)
      if (r === TORSO_RINGS - 1) hips[c].copy(v)
      put(trunk, r, c, v)
    })
    // Lipatan kain, makin dalam ke bawah.
    const fold = (c: number, depth: number) => depth * Math.sin((c / COLS) * Math.PI * 2 * 13 + 0.9 * Math.sin((c / COLS) * Math.PI * 6))
    const [left, right] = joints
    down.subVectors(q.addVectors(left[1], right[1]), v.addVectors(left[0], right[0])).normalize()
    side.subVectors(left[0], right[0]).normalize()
    for (let k = 1; k < SKIRT_RINGS; k++) {
      const t = (k / (SKIRT_RINGS - 1)) * HEM, r = shape.leg[k] + EASE + 0.012 + 0.045 * smooth(0.2, HEM, t)
      path(left, t, center, axis)
      path(right, t, q, v)
      const [lx, ly, lz] = center.toArray()
      side.set(lx - q.x, ly - q.y, lz - q.z)
      center.add(q).multiplyScalar(0.5)
      axis.add(v).normalize()
      // Kaki yang bersilangan saat melangkah tidak boleh membalik sisi kainnya.
      const apart = side.length(), across = before.subVectors(left[0], right[0]).normalize()
      side.addScaledVector(axis, -side.dot(axis))
      const half = side.length() / 2
      if (side.dot(across) < 0.02) side.addScaledVector(across, 0.03 + apart * 0.1)
      side.addScaledVector(across, 0.04).addScaledVector(axis, -side.dot(axis)).normalize()
      front.crossVectors(axis, side)
      const own = smooth(0, 0.62, t), depth = 0.012 * smooth(0, HEM, t)
      for (let c = 0; c < COLS; c++) {
        const angle = (c / COLS) * Math.PI * 2, s = Math.sin(angle), f = Math.cos(angle), reach = r + fold(c, depth)
        v.copy(center).addScaledVector(side, s * reach + half * Math.min(1, Math.max(-1, s * 2.2))).addScaledVector(front, f * reach)
        if (own < 1) v.lerp(q.copy(hips[c]).addScaledVector(down, t * shape.hipDrop), 1 - own)
        put(trunk, TORSO_RINGS - 1 + k, c, v)
      }
    }
    bend(trunk)

    sleeves.forEach((patch, i) => {
      const line = joints[2 + i], [upper, fore] = arms[i], out = i ? -1 : 1
      for (let row = 0; row < patch.rings; row++) {
        const k = Math.max(0, row - LID.length), [t, scale] = LID[row] ?? [-0.12 + (k / (ARM_RINGS - 1)) * (CUFF + 0.12), 1], wide = smooth(0.1, CUFF, t), r = shape.arm[k] + 0.02 + 0.062 * wide
        path(line, t, center, axis)
        // Arah acuan dibawa oleh tulangnya, supaya kainnya tidak terpuntir saat lengan turun.
        front.set(0, 0, 1).transformDirection(turned.multiplyMatrices(inverse, upper.matrixWorld).multiply(skeleton.boneInverses[skeleton.bones.indexOf(upper)]))
        v.set(0, 0, 1).transformDirection(turned.multiplyMatrices(inverse, fore.matrixWorld).multiply(skeleton.boneInverses[skeleton.bones.indexOf(fore)]))
        front.lerp(v, smooth(0.72, 1.28, t)).addScaledVector(axis, -front.dot(axis)).normalize()
        side.crossVectors(front, axis).multiplyScalar(out)
        // Kain longgar menggantung di bawah lengan.
        down.set(0, -1, 0).addScaledVector(axis, axis.y)
        center.addScaledVector(down, (r - shape.arm[k] - 0.012) * 0.85 * wide)
        for (let c = 0; c < ARM_COLS; c++) {
          const angle = (c / ARM_COLS) * Math.PI * 2, reach = r * scale + 0.006 * wide * Math.sin(angle * 7 + i)
          put(patch, row, c, v.copy(center).addScaledVector(side, Math.sin(angle) * reach * out).addScaledVector(front, Math.cos(angle) * reach))
        }
      }
      bend(patch)
    })
    geometry.getAttribute('position').needsUpdate = geometry.getAttribute('normal').needsUpdate = true
  }

  let on = false
  const toga: Toga = {
    robe, cap, update,
    get on() { return on },
    set on(next) {
      if (on === next) return
      on = next
      body.geometry = next ? shape.body : bare
      if (next) { object.add(robe); skeleton.bones[headIndex].add(cap); update() } else { robe.removeFromParent(); cap.removeFromParent() }
    },
    // Dari depan kiri ke depan kanan, lewat depan wajah.
    tassel(at, part = 1) { tuft.rotation.y = -0.75 - (Math.PI - 1.5) * (at === 'kiri' ? 1 - part : part) },
  }
  toga.tassel('kiri')
  return toga
}

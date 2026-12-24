// GLB dari Tripo memakai EXT_meshopt_compression dan atribut terkuantisasi, yang tidak dibaca Godot.
// Pakai: node tools/buka_glb.mjs masuk.glb keluar.glb
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const [masuk, keluar] = process.argv.slice(2);
const d = readFileSync(masuk), panjang = d.readUInt32LE(12);
if (d.toString('latin1', 0, 4) !== 'glTF') throw new Error('bukan GLB');
const j = JSON.parse(d.toString('utf8', 20, 20 + panjang)), awal = 20 + panjang + 8;
await MeshoptDecoder.ready;

// Setiap bufferView jadi byte biasa.
const isi = j.bufferViews.map((v) => {
  const x = v.extensions?.EXT_meshopt_compression;
  if (!x) return Buffer.from(d.subarray(awal + (v.byteOffset ?? 0), awal + (v.byteOffset ?? 0) + v.byteLength));
  const o = new Uint8Array(x.count * x.byteStride), a = awal + (x.byteOffset ?? 0);
  MeshoptDecoder.decodeGltfBuffer(o, x.count, x.byteStride, new Uint8Array(d.subarray(a, a + x.byteLength)), x.mode, x.filter);
  delete v.extensions;
  return Buffer.from(o.buffer);
});

// Atribut bilangan bulat jadi float; sendi dan bobot dibiarkan.
const N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const J = { 5120: [Int8Array, 127], 5121: [Uint8Array, 255], 5122: [Int16Array, 32767], 5123: [Uint16Array, 65535] };
const sudah = new Set();
for (const m of j.meshes) for (const p of m.primitives) for (const [nama, i] of Object.entries(p.attributes)) {
  const a = j.accessors[i], jenis = J[a.componentType];
  if (!jenis || !/^(POSITION|NORMAL|TANGENT|TEXCOORD)/.test(nama) || sudah.has(i)) continue;
  sudah.add(i);
  const [Larik, maks] = jenis, n = N[a.type], b = Larik.BYTES_PER_ELEMENT, v = j.bufferViews[a.bufferView];
  const langkah = v.byteStride ?? n * b, o = new Float32Array(a.count * n), s = isi[a.bufferView];
  for (let q = 0; q < a.count; q++) for (let c = 0; c < n; c++) {
    const di = (a.byteOffset ?? 0) + q * langkah + c * b;
    const x = b === 1 ? (Larik === Int8Array ? s.readInt8(di) : s.readUInt8(di)) : Larik === Int16Array ? s.readInt16LE(di) : s.readUInt16LE(di);
    o[q * n + c] = a.normalized ? Math.max(x / maks, -1) : x;
  }
  if (a.min && a.normalized) { a.min = a.min.map((x) => Math.max(x / maks, -1)); a.max = a.max.map((x) => Math.max(x / maks, -1)); }
  a.bufferView = j.bufferViews.push({ buffer: 0, target: 34962 }) - 1;
  isi.push(Buffer.from(o.buffer)); a.componentType = 5126; delete a.byteOffset; delete a.normalized;
}

// Susun ulang jadi satu buffer.
const potong = []; let letak = 0;
j.bufferViews.forEach((v, i) => {
  const sisa = (4 - (isi[i].length % 4)) % 4;
  v.buffer = 0; v.byteOffset = letak; v.byteLength = isi[i].length;
  potong.push(isi[i], Buffer.alloc(sisa)); letak += isi[i].length + sisa;
});
j.buffers = [{ byteLength: letak }];
for (const k of ['extensionsUsed', 'extensionsRequired']) {
  j[k] = (j[k] ?? []).filter((x) => x !== 'EXT_meshopt_compression' && x !== 'KHR_mesh_quantization');
  if (!j[k].length) delete j[k];
}
let teks = Buffer.from(JSON.stringify(j)); teks = Buffer.concat([teks, Buffer.alloc((4 - (teks.length % 4)) % 4, 32)]);
const kepala = Buffer.alloc(20), bagian = Buffer.alloc(8);
kepala.write('glTF', 0, 'latin1'); kepala.writeUInt32LE(2, 4); kepala.writeUInt32LE(28 + teks.length + letak, 8);
kepala.writeUInt32LE(teks.length, 12); kepala.writeUInt32LE(0x4e4f534a, 16);
bagian.writeUInt32LE(letak, 0); bagian.writeUInt32LE(0x004e4942, 4);
writeFileSync(keluar, Buffer.concat([kepala, teks, bagian, ...potong]));
console.log(`${keluar}: ${(28 + teks.length + letak) >> 10} KB, ${j.meshes.length} mesh, ${j.animations?.length ?? 0} animasi`);

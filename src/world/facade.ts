import * as THREE from 'three'

/** 1 saat malam: jendela yang ada orangnya menyala. Dipakai bersama semua material. */
export const NIGHT = { value: 0 }
const LIT = 0.33
const hash = (x: number, y: number) => { const s = Math.sin(x * 41.3 + y * 289.1) * 43758.5453; return s - Math.floor(s) }
/** Nomor gedung yang bulat, supaya pilihannya tidak goyah oleh pembulatan di kartu grafis. */
const house = (seed: number) => Math.floor(Math.abs(seed) * 256 + 0.5)
/** Rumus yang sama dengan shader di bawah: menyala atau tidaknya sebuah jendela tetap untuk selamanya. */
export const litWindow = (seed: number, column: number, floor: number): boolean => hash(column + house(seed), floor + house(seed) * 2 + 7) < LIT
/** Cahaya dari dalam ruangan: `r` angka acak jendela itu, `up` 0 di ambang sampai 1 di atas. */
const ROOM_LIGHT = `
uniform float uNight;
vec3 roomLight(float r, float up) {
  vec3 tint = mix(vec3(1.0, 0.62, 0.3), vec3(0.85, 0.92, 1.0), step(0.6, fract(r * 91.7)));
  return tint * (0.25 + 0.5 * fract(r * 37.3)) * mix(0.55, 1.0, up);
}`

/** Kaca gedung ikonik: tiap petak 3,2 x 3,5 m dianggap satu ruangan. */
export function addRoomLights(material: THREE.MeshStandardMaterial) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = NIGHT
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPane;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPane = (modelMatrix * vec4(position, 1.0)).xyz;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vPane;${ROOM_LIGHT}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if (uNight > 0.0) {
  vec3 room = floor(vPane / vec3(3.2, 3.5, 3.2));
  float r = fract(sin(dot(room, vec3(41.3, 289.1, 113.7))) * 43758.5453);
  totalEmissiveRadiance += roomLight(r, fract(vPane.y / 3.5)) * step(r, ${LIT}) * uNight;
}`)
  }
}

/**
 * Menambah jendela per lantai ke material dinding.
 * Atribut `wall`: x = jarak dari ujung dinding, y = panjang dinding, z = tinggi gedung (0 untuk atap).
 * Atribut `seed`: angka acak per gedung, negatif untuk rumah.
 */
export function addWindows(material: THREE.MeshStandardMaterial) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = NIGHT
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 wall;\nattribute float seed;\nvarying vec3 vWall;\nvarying float vUp;\nvarying float vSeed;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWall = wall;\nvUp = position.y;\nvSeed = seed;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vWall;
varying float vUp;
varying float vSeed;
#define WALL_AVERAGE 0.35
float gGlass = 0.0;
vec3 gRoom = vec3(0.0);${ROOM_LIGHT}
float boxMask(vec2 p, vec2 halfSize, vec2 aa) {
  vec2 d = smoothstep(halfSize + aa, halfSize - aa, abs(p));
  return d.x * d.y;
}
float hash21(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }`)
      .replace('#include <map_fragment>', '')
      .replace('#include <color_fragment>', `#include <color_fragment>
#ifdef USE_MAP
  // Dinding dicat: tekstur hanya menyumbang noda dan terang-gelap, warnanya dari cat.
  float stain = dot(texture2D(map, vMapUv).rgb, vec3(0.333));
  float broad = dot(texture2D(map, vMapUv * 0.13).rgb, vec3(0.333));
  diffuseColor.rgb *= clamp(0.55 + 0.45 * (stain + broad) * 0.5 / WALL_AVERAGE, 0.6, 1.15);
#endif
if (vWall.z > 0.5) {
  bool house = vSeed < 0.0;
  vec2 bay = house ? vec2(3.2, 3.5) : vec2(3.5, 3.5);
  vec2 win = house ? vec2(1.3, 1.3) : vec2(2.4, 1.5);
  float columns = floor((vWall.y - 0.6) / bay.x);
  // Gedung melengkung tersusun dari dinding pendek: tiap ruas mendapat satu jendela sempit.
  if (columns < 1.0 && vWall.y > 1.4) { columns = 1.0; bay.x = vWall.y; win.x = min(win.x, vWall.y * 0.7); }
  float floors = max(1.0, floor(vWall.z / bay.y + 0.2));
  bay.y = vWall.z / floors;
  vec2 cell = vec2((vWall.x - (vWall.y - columns * bay.x) * 0.5) / bay.x, vUp / bay.y);
  vec2 id = floor(cell);
  float inWall = step(0.0, id.x) * step(id.x, columns - 0.5) * step(id.y, floors - 0.5);
  vec2 p = (fract(cell) - vec2(0.5, 0.53)) * bay;
  vec2 aa = max(fwidth(vec2(vWall.x, vUp)) * 0.75, vec2(0.004));
  float rnd = hash21(id + abs(vSeed) * 17.0);
  // Sebagian rumah punya dinding tanpa jendela.
  if (house && rnd < 0.35) inWall = 0.0;
  float frame = boxMask(p, win * 0.5 + 0.07, aa) * inWall;
  float glass = boxMask(p, win * 0.5, aa) * inWall;
  float mullion = 1.0 - smoothstep(0.025 + aa.x, 0.025 - aa.x, abs(house ? p.x : abs(p.x) - win.x / 6.0));
  glass *= mix(1.0, mullion, step(aa.x, 0.06));
  vec3 frameColor = house ? mix(vec3(0.24, 0.15, 0.09), vec3(0.62), step(0.5, fract(vSeed * 7.3))) : vec3(0.55, 0.57, 0.58);
  vec3 glassColor = mix(vec3(0.025, 0.035, 0.04), vec3(0.32, 0.29, 0.24), step(0.72, rnd) * 0.6);
  // Kusen menjorok ke dalam: bagian atas kaca teduh.
  glassColor *= mix(0.35, 1.0, smoothstep(win.y * 0.5, win.y * 0.5 - 0.35, p.y));
  float sill = boxMask(p + vec2(0.0, win.y * 0.5 + 0.13), vec2(win.x * 0.5 + 0.14, 0.05), aa) * inWall;
  float streak = smoothstep(win.y * 0.5 + 0.9, win.y * 0.5 + 0.15, -p.y) * step(p.y, -win.y * 0.5) * step(abs(p.x), win.x * 0.5) * inWall;
  diffuseColor.rgb *= 1.0 - 0.12 * streak;
  if (!house) {
    float slab = smoothstep(0.16 + aa.y, 0.16 - aa.y, abs(fract(cell.y + 0.5) - 0.5) * bay.y);
    diffuseColor.rgb *= mix(1.0, 0.8, slab);
  }
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6), sill * 0.6);
  diffuseColor.rgb = mix(diffuseColor.rgb, frameColor, frame);
  diffuseColor.rgb = mix(diffuseColor.rgb, glassColor, glass);
  // Percikan tanah dan lumut di kaki dinding.
  diffuseColor.rgb *= mix(0.72, 1.0, smoothstep(0.0, 0.9, vUp));
  gGlass = glass;
  float number = floor(abs(vSeed) * 256.0 + 0.5), who = hash21(id + vec2(number, number * 2.0 + 7.0));
  gRoom = roomLight(who, clamp(p.y / win.y + 0.5, 0.0, 1.0)) * step(who, ${LIT}) * glass * uNight;
}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += gRoom;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.08, gGlass);')
      .replace('#include <normal_fragment_maps>', 'vec3 flatNormal = normal;\n#include <normal_fragment_maps>\nnormal = normalize(mix(normal, flatNormal, gGlass));')
  }
}

/** Memecah pengulangan tekstur pada bidang luas dengan variasi terang berskala besar. */
export function addVariation(material: THREE.MeshStandardMaterial, strength: number) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vGround;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = position.xz;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec2 vGround;
float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float noise2(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y);
}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
float patchy = noise2(vGround * 0.045) * 0.55 + noise2(vGround * 0.21) * 0.3 + noise2(vGround * 0.9) * 0.15;
diffuseColor.rgb *= 1.0 + (patchy - 0.5) * ${strength.toFixed(2)};`)
  }
  // Tanpa ini, kekuatan berbeda tetap menghasilkan teks fungsi yang sama.
  material.userData.variant = strength
}

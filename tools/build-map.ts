import { readFileSync, writeFileSync } from 'node:fs'
import { applyCorrections } from '../src/map/corrections.ts'
import { parseOsm } from '../src/map/parse.ts'

const raw = JSON.parse(readFileSync('data/osm-raw.json', 'utf8')) as { elements: unknown[] }
const map = applyCorrections(parseOsm(raw.elements))
const json = JSON.stringify(map, (key, value) =>
  typeof value === 'number' && key !== 'id' ? Math.round(value * 100) / 100 : value)
writeFileSync('public/map.json', json)

console.log(`${map.buildings.length} bangunan, ${map.roads.length} jalan, ${map.water.length} perairan, ${(json.length / 1e6).toFixed(1)} MB`)
for (const name of ['Gedung Tokong Nanas', 'Danau Galau (Situ Tekno)']) {
  const found = map.buildings.find((b) => b.name === name) ?? map.water.find((w) => w.name === name)
  if (!found) throw new Error(`${name} tidak ada di data OSM`)
  console.log(name, 'levels' in found ? `${found.levels} lantai` : `${found.ring.length} titik`)
}

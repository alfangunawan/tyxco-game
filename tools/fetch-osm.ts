import { existsSync, mkdirSync, writeFileSync } from 'node:fs'

const OUT = 'data/osm-raw.json'
const BOX = '-6.985,107.622,-6.965,107.640'

if (existsSync(OUT)) {
  console.log(`${OUT} sudah ada, tidak mengunduh ulang`)
} else {
  const query = `[out:json][timeout:120];(way["building"](${BOX});relation["building"](${BOX});way["highway"](${BOX});way["natural"="water"](${BOX});relation["natural"="water"](${BOX}););out tags geom;`
  const res = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'User-Agent': 'osm-map-build/1.0' },
    body: new URLSearchParams({ data: query }),
  })
  if (!res.ok) throw new Error(`Overpass menjawab ${res.status}: ${(await res.text()).slice(0, 300)}`)
  const data = (await res.json()) as { elements: unknown[]; remark?: string }
  if (data.remark) throw new Error(`Data OSM tidak lengkap: ${data.remark}`)
  mkdirSync('data', { recursive: true })
  writeFileSync(OUT, JSON.stringify(data))
  console.log(`${data.elements.length} elemen disimpan ke ${OUT}`)
}

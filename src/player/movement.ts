import { keepInWorld } from '../map/places.ts'
import type { P2, Road } from '../map/types.ts'
import { closest, type Collider } from './collision.ts'
import type { InputState } from './input.ts'

export const WALK_SPEED = 1.6
export const RUN_SPEED = 4.5
export const RADIUS = 0.35
const ACCELERATION = 9
const TURN_RATE = 11
/** Batas satu langkah, supaya kembali dari tab lain tidak meloncatkan pemain. */
export const MAX_DT = 0.1

/** `heading` 0 menghadap z positif (selatan), sama dengan arah muka model karakter. */
export interface Mover { pos: P2; heading: number; speed: number }

export function turnToward(from: number, to: number, amount: number): number {
  const diff = Math.atan2(Math.sin(to - from), Math.cos(to - from))
  return from + diff * Math.min(1, amount)
}

/** `tired`: lari berubah menjadi jalan. */
export function step(m: Mover, i: InputState, camYaw: number, rawDt: number, c: Collider, tired = false): Mover {
  const dt = Math.min(rawDt, MAX_DT)
  if (dt <= 0) return m
  const moving = i.x !== 0 || i.z !== 0
  const target = moving ? (i.run && !tired ? RUN_SPEED : WALK_SPEED) : 0
  const change = Math.max(-ACCELERATION * dt, Math.min(ACCELERATION * dt, target - m.speed))
  const speed = m.speed + change

  const sin = Math.sin(camYaw), cos = Math.cos(camYaw)
  const dir = moving ? Math.atan2(i.x * cos + i.z * sin, i.z * cos - i.x * sin) : m.heading
  const to: P2 = [m.pos[0] + Math.sin(dir) * speed * dt, m.pos[1] + Math.cos(dir) * speed * dt]
  const pos = c.move(m.pos, keepInWorld(to), RADIUS)
  const actual = Math.hypot(pos[0] - m.pos[0], pos[1] - m.pos[1]) / dt
  return { pos, heading: turnToward(m.heading, dir, TURN_RATE * dt), speed: Math.min(speed, actual) }
}

export function nearestRoadPoint(p: P2, roads: Road[]): P2 {
  let best = p, distance = Infinity
  for (const road of roads) {
    for (let i = 1; i < road.line.length; i++) {
      const q = closest(p, road.line[i - 1], road.line[i])
      const d = Math.hypot(p[0] - q[0], p[1] - q[1])
      if (d < distance) { distance = d; best = q }
    }
  }
  return best
}

import { keepInWorld } from '../map/places.ts'
import type { P2 } from '../map/types.ts'
import type { Collider } from './collision.ts'
import type { InputState } from './input.ts'
import { MAX_DT, RADIUS } from './movement.ts'

/** 40 km/jam. */
export const MAX_SPEED = 11.1
const REVERSE_SPEED = 1.5
const ACCELERATION = 3.5
const BRAKE = 8
const DRAG = 2
const MOTOR_RADIUS = 0.5
/** Belokan tertajam, dibatasi jari-jari putar saat pelan dan gaya samping saat kencang. */
const TURN_RADIUS = 2.4
const SIDE_ACCELERATION = 5

/** `speed` negatif berarti mundur; `lean` positif berarti miring ke kanan; `steer` -1 (kiri) sampai 1 (kanan); `crash` laju yang baru saja hilang karena menabrak (m/s). */
export interface Rider { pos: P2; heading: number; speed: number; lean: number; steer: number; crash?: number }

const toward = (from: number, to: number, change: number) => from + Math.max(-change, Math.min(change, to - from))

export function ride(m: Rider, i: InputState, rawDt: number, c: Collider): Rider {
  const dt = Math.min(rawDt, MAX_DT)
  if (dt <= 0) return m
  let speed = m.speed
  if (i.z < 0) speed = toward(speed, MAX_SPEED, (speed < 0 ? BRAKE : ACCELERATION) * dt)
  else if (i.z > 0) speed = speed > 0 ? toward(speed, 0, BRAKE * dt) : toward(speed, -REVERSE_SPEED, DRAG * dt)
  else speed = toward(speed, 0, DRAG * dt)

  const steer = toward(m.steer, i.x, 3.5 * dt)
  const pace = Math.abs(speed)
  const turn = steer * Math.min(pace / TURN_RADIUS, SIDE_ACCELERATION / Math.max(pace, 0.1))
  const heading = m.heading - turn * Math.sign(speed) * dt
  const wish: P2 = [m.pos[0] + Math.sin(heading) * speed * dt, m.pos[1] + Math.cos(heading) * speed * dt]
  const pos = c.move(m.pos, keepInWorld(wish), MOTOR_RADIUS)
  const actual = Math.hypot(pos[0] - m.pos[0], pos[1] - m.pos[1]) / dt
  const lean = toward(m.lean, Math.atan((pace * turn) / 9.81), 1.6 * dt)
  return { pos, heading, speed: Math.sign(speed) * Math.min(pace, actual), lean, steer, crash: Math.max(0, pace - actual) }
}

/** Tempat berdiri setelah turun: kiri, kanan, belakang, depan, lalu titik bebas terdekat. */
export function dismount(m: Rider, c: Collider): P2 {
  const sin = Math.sin(m.heading), cos = Math.cos(m.heading)
  for (const [side, front] of [[0.8, 0], [-0.8, 0], [0, -1.5], [0, 1.5]]) {
    const p: P2 = [m.pos[0] + cos * side + sin * front, m.pos[1] - sin * side + cos * front]
    const reached = c.move(m.pos, p, RADIUS)
    if (Math.hypot(reached[0] - p[0], reached[1] - p[1]) < 0.05 && !c.blocked(p, RADIUS - 0.01)) return p
  }
  return c.nearestFree(m.pos, RADIUS)
}

import { julukan } from '../story/julukan.ts'
import type { GameContext, MiniGame } from './minigame.ts'

export function createPanggung({ g, done }: GameContext): MiniGame {
  return { modal: false, running: false, async start() { done({ effect: {}, remember: { julukan: julukan(g.story.status, g.story.memory) } }) }, update() {}, stop() {} }
}

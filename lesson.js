import { boot } from './play/simulation.js'
import { performanceOnIncisor } from './play/walk.js'
import { World, backdropReady } from './play/world.js'

export async function prepare(canvas) {
  const [game] = await Promise.all([boot(), backdropReady])
  const ctx = canvas.getContext('2d')
  const scene = new World(game.course)
  scene.place(canvas.width, canvas.height, 1)
  scene.cx = 191
  const tapes = [false, true].map(loaded => performanceOnIncisor(game, loaded))
  return function draw(load, sample = 0) {
    const tape = tapes[load]
    const last = tape.length - 1
    const still = tape[Math.min(last, Math.round(sample))]
    scene.paint(ctx, still, { quiet: true })
    return sample >= last
  }
}

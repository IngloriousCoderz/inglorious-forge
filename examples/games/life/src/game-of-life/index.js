import { createLifeGame } from "@/game.js"

import { lifeBoard, livingCells, seed } from "./board.js"

/**
 * Three patterns that between them show most of what Conway's rules do: the blinker
 * never changes shape, the block is unchanging, and the glider walks away across the
 * board forever.
 */
const PATTERNS = [
  [
    [10, 10],
    [10, 11],
    [10, 12],
  ],
  [
    [14, 30],
    [14, 31],
    [15, 30],
    [15, 31],
  ],
  [
    [20, 51],
    [21, 52],
    [22, 50],
    [22, 51],
    [22, 52],
  ],
]

/**
 * Conway's Game of Life.
 *
 * A cell has no identity and nothing to do on its own: whether it lives is the
 * board's decision, taken for every square at once. So cells are not entities. The
 * board is the one entity, holding a typed array with a byte per square, and a
 * generation is a loop over it. This is how to keep any crowd handled as a whole
 * (particles, a sand pile, a swarm), while things that act on their own and that the
 * player tells apart stay entities, as the foxes and rabbits do.
 *
 * A Conway world is its rules plus where the cells start, so the starting cells are an
 * argument rather than a fixed arrangement: that is what lets the same world be set up
 * with one pattern on it while being worked out, and with three on it to be looked at.
 */
export function createGameOfLife({ patterns = PATTERNS, fps } = {}) {
  return createLifeGame({
    fps,
    types: { Board: [lifeBoard(patterns)] },
    board: { generation: 0, alive: seed(patterns) },
    readout: ({ board }) =>
      `Generation ${board.generation} - ${livingCells(board)} cells`,
  })
}

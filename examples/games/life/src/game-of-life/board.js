import { scratch } from "@inglorious/utils/data-structures/scratch.js"

import {
  BOARD_COLUMNS,
  BOARD_ROWS,
  BOARD_X,
  BOARD_Z,
  CELL_SIZE,
} from "@/constants.js"

import { CELL_COLOR } from "./constants.js"

const DEAD = 0
const ALIVE = 1
const SQUARES = BOARD_ROWS * BOARD_COLUMNS
const SURVIVES_ON = [2, 3]
const IS_BORN_ON = 3
const ONE = 1
const FIRST_GENERATION = 0
const GAP = 1 // between neighbouring cells, so a block reads as four

/**
 * The board of a Game of Life: `alive` holds one byte per square, row by row, 1 where
 * a cell lives. It wraps around both ways, so the far side of the board is next door.
 *
 * A generation is decided for every square before any of them changes, which is why
 * it is worked out into a scratch array and copied back at the end: a cell that dies
 * here must still count as a neighbour for the squares after it.
 *
 * @param {number[][][]} patterns - What `reset` puts back: lists of `[row, column]`.
 */
export function lifeBoard(patterns) {
  return {
    tick(board) {
      const next = scratch("life-next", SQUARES, Uint8Array)

      for (let row = 0; row < BOARD_ROWS; row++) {
        for (let column = 0; column < BOARD_COLUMNS; column++) {
          const square = row * BOARD_COLUMNS + column
          const neighbours = countNeighbours(board.alive, row, column)
          next[square] = (
            board.alive[square]
              ? SURVIVES_ON.includes(neighbours)
              : neighbours === IS_BORN_ON
          )
            ? ALIVE
            : DEAD
        }
      }

      board.alive.set(next)
      board.generation++
    },

    reset(board) {
      board.alive = seed(patterns)
      board.generation = FIRST_GENERATION
    },

    render(board, ctx) {
      ctx.save()
      ctx.fillStyle = CELL_COLOR
      for (let square = 0; square < SQUARES; square++) {
        if (!board.alive[square]) continue
        const column = square % BOARD_COLUMNS
        const row = (square - column) / BOARD_COLUMNS
        ctx.fillRect(
          BOARD_X + column * CELL_SIZE,
          row * CELL_SIZE - BOARD_Z,
          CELL_SIZE - GAP,
          CELL_SIZE - GAP,
        )
      }
      ctx.restore()
    },
  }
}

/** How many cells are alive. */
export function livingCells({ alive }) {
  let count = 0
  for (let square = 0; square < SQUARES; square++) count += alive[square]
  return count
}

/**
 * A board's squares with the cells of `patterns` alive.
 * @param {number[][][]} patterns - Lists of `[row, column]`.
 * @returns {Uint8Array}
 */
export function seed(patterns) {
  const alive = new Uint8Array(SQUARES)
  for (const pattern of patterns) {
    for (const [row, column] of pattern) {
      alive[row * BOARD_COLUMNS + column] = ALIVE
    }
  }
  return alive
}

function countNeighbours(alive, row, column) {
  let count = -alive[row * BOARD_COLUMNS + column]
  for (let dr = -ONE; dr <= ONE; dr++) {
    const r = (row + dr + BOARD_ROWS) % BOARD_ROWS
    for (let dc = -ONE; dc <= ONE; dc++) {
      const c = (column + dc + BOARD_COLUMNS) % BOARD_COLUMNS
      count += alive[r * BOARD_COLUMNS + c]
    }
  }
  return count
}

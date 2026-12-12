import test from 'node:test'
import assert from 'node:assert/strict'
import { generate, describe, TOPICS, LEVEL_COUNT } from '../src/math.js'
import {solve} from "./solve.js"

function checkBoard(options) {
  const { prompt, highlight, explanation, tiles } = generate(options)
  assert.ok(prompt.endsWith(highlight) && prompt.length <= 24)
  assert.ok(explanation.length > 0)
  assert.equal(tiles.length, 30)
  assert.equal(tiles[13], null)
  assert.equal(new Set(tiles.filter(Boolean).map(t => t.label)).size, 29)

  const targets = tiles.filter(t => t?.correct)
  assert.ok(targets.length >= 7 && targets.length <= 12)
  for (const tile of tiles.filter(Boolean)) {
    assert.match(tile.label, /^\d{1,3}([+−×÷/]\d{1,3})?$/)
    assert.ok(tile.label.length <= 5)
    assert.equal(tile.correct, solve(prompt, tile.label), `${prompt}, tile ${tile.label}`)
  }
  if (prompt.startsWith('Munch answers of ')) {
    for (const sign of '+−×÷') {
      assert.ok(targets.some(t => t.label.includes(sign)))
    }
  }
}

test('first board has the introductory goal and eight matches', () => {
  const { prompt, highlight, tiles } = generate()
  assert.equal(prompt, 'Munch multiples of 3')
  assert.equal(highlight, '3')
  assert.equal(tiles.filter(t => t?.correct).length, 8)
})

test('all 60 campaign boards match the map, with mixed finales every ten stages', () => {
  assert.equal(LEVEL_COUNT, 60)
  for (let level = 1; level <= LEVEL_COUNT; level++) {
    const { tiles, ...goal } = generate({ level, seed: 73 })
    assert.deepEqual(goal, describe(level))
    assert.equal(goal.prompt.startsWith('Munch answers of '), level % 10 === 0)
    for (const seed of [0, 1, 28, 54, 1234]) checkBoard({ level, seed })
  }
})

test('practice and sprint deals have exact solutions at every difficulty', () => {
  assert.equal(new Set(TOPICS.map(t => t.id)).size, 12)
  for (const { id: topic } of TOPICS) {
    for (let level = 1; level <= LEVEL_COUNT; level++) {
      for (const seed of [1, 4, 9, 17, 42, 99, 65536]) checkBoard({ topic, level, seed })
    }
  }
})

test('a seed reproduces a board without affecting other rounds', () => {
  for (const topic of [null, ...TOPICS.map(t => t.id)]) {
    const options = { level: 57, seed: 20261230, topic }
    const board = generate(options)
    assert.notDeepEqual(generate({ ...options, seed: 20261231 }).tiles, board.tiles)
    assert.deepEqual(generate(options), board)
  }
})

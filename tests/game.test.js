import test from 'node:test'
import assert from 'node:assert/strict'
import {act, advance, revealMatch, createGame, stars, step, tick, worldFor} from '../src/game.js'
import {LEVEL_COUNT, TOPICS, generate} from '../src/math.js'

const target = game => game.tiles.findIndex(t => t?.correct)
const decoy = game => game.tiles.findIndex(t => t && !t.correct && !t.missed)

function finish(game) {
  while (game.status === 'playing') {
    const next = target(game)
    assert.notEqual(next, -1, 'no targets remain on a board still in play')
    assert.equal(act(game, next).type, 'munch')
  }
  assert.equal(game.status, 'won')
  assert.equal(game.found, game.target)
  assert.equal(target(game), -1)
}

test('all 60 Adventure levels preserve every target and are winnable in sequence', () => {
  let game = createGame({seed: 54})
  for (let level = 1; level <= LEVEL_COUNT; level++) {
    assert.equal(game.level, level)
    assert.equal(worldFor(level), Math.floor((level - 1) / 20))
    assert.equal(game.lives, 3)
    assert.equal(game.score, 0)
    assert.equal(game.enemies.length, level <= 20 ? 1 : 2)
    const original = generate({level, seed: game.seed})
    assert.deepEqual(game.tiles.filter(t => t?.correct), original.tiles.filter(t => t?.correct))
    finish(game)
    assert.equal(stars(game), 3)
    assert.equal(act(game, decoy(game)), null)
    assert.equal(tick(game, 30000), null)
    if (level < LEVEL_COUNT) game = advance(game, 100 + level)
  }
})

test('two foes still spawn when the primary perches are targets or too close', () => {
  const game = createGame({level: 60, seed: 2251})
  assert.equal(new Set(game.enemies).size, 2)
  for (const enemy of game.enemies) {
    assert.equal(game.tiles[enemy], null)
    assert.notEqual(enemy, game.player)
  }
  finish(game)
})

test('walking stays on the board and does not eat until confirmed', () => {
  assert.equal(step(0, -1, 0), 0)
  assert.equal(step(5, 1, 0), 5)
  assert.equal(step(4, 0, -1), 4)
  assert.equal(step(25, 0, 1), 25)
  const game = createGame({seed: 54})
  assert.equal(tick(game, 60000), null)
  assert.equal(game.untilMove, game.interval)
  const right = step(game.player, 1, 0)
  assert.equal(act(game, right, false).type, 'move')
  assert.equal(game.player, right)
  assert.equal(game.found, 0)
  assert.equal(act(game, game.player).points, 100)
  assert.equal(act(game, game.player).type, 'move')
  assert.equal(game.score, 100)
  assert.equal(game.found, 1)
})

test('combos increase points up to 200, misses break the combo and hints cost a star', () => {
  const game = createGame({seed: 54})
  for (const points of [100, 120, 140, 160, 180, 200, 200]) {
    assert.equal(act(game, target(game)).points, points)
  }
  assert.equal(game.score, 1100)
  assert.equal(act(game, decoy(game)).type, 'hit')
  assert.equal(game.lives, 2)
  assert.equal(act(game, target(game)).points, 100)
  assert.equal(stars(game), 2)
  game.hinted = true
  assert.equal(stars(game), 1)
})

test('the fourth munch grants a single shield against a foe, then collisions cost hearts', () => {
  const game = createGame({seed: 54})
  for (let i = 1; i <= 4; i++) assert.equal(act(game, target(game)).shield, i === 4)
  assert.equal(act(game, game.enemies[0]).type, 'block')
  assert.equal(game.shield, false)
  assert.equal(game.lives, 3)
  assert.equal(game.misses, 0)
  for (let lives = 2; lives >= 0; lives--) {
    assert.notEqual(game.enemies[0], game.player)
    assert.deepEqual(act(game, game.enemies[0], false), {type: 'hit', enemy: true})
    assert.equal(game.lives, lives)
  }
  assert.equal(game.status, 'over')
  assert.equal(act(game, target(game)), null)
})

test('an approaching foe warns, attacks and retreats without changing any tiles', () => {
  const game = createGame({seed: 54})
  const tiles = structuredClone(game.tiles)
  act(game, game.enemies[0] - 1, false)
  assert.equal(tick(game, game.interval - 700).type, 'warning')
  assert.equal(tick(game, 300), null)
  assert.deepEqual(tick(game, 400, () => 0), {type: 'hit', enemy: true})
  assert.equal(game.lives, 2)
  assert.equal(game.warning, false)
  assert.equal(game.untilMove, game.interval)
  assert.notEqual(game.player, game.enemies[0])
  assert.deepEqual(game.tiles, tiles)
})

test('Sprint carries score and remaining time, loses five seconds on a miss and ends at zero', () => {
  const game = createGame({mode: 'sprint', seed: 42})
  assert.equal(game.enemies.length, 0)
  tick(game, 1200)
  act(game, decoy(game))
  assert.equal(game.time, 53800)
  finish(game)
  const next = advance(game, 7)
  assert.equal(next.score, game.score)
  assert.equal(next.total, game.found)
  assert.equal(next.time, 53800)
  assert.equal(next.found, 0)
  tick(next, 53799)
  assert.equal(next.status, 'playing')
  assert.equal(tick(next, 10).type, 'timeout')
  assert.equal(next.time, 0)
  assert.equal(next.status, 'over')
  assert.equal(act(next, target(next)), null)
})

test('a last-second Sprint miss cannot make the clock negative', () => {
  const game = createGame({mode: 'sprint', seed: 9})
  tick(game, 57000)
  act(game, decoy(game))
  assert.equal(game.time, 0)
  assert.equal(game.status, 'over')
})

test('Endless carries points, increases speed and heals a heart after three boards', () => {
  let game = createGame({mode: 'endless', seed: 10})
  act(game, decoy(game))
  for (let level = 1; level <= 6; level++) {
    finish(game)
    const next = advance(game, level)
    assert.equal(next.score, game.score)
    assert.equal(next.total, game.total)
    assert.equal(game.lives, level <= 3 ? 2 : 3, 'advancing must not change the previous result')
    assert.equal(next.lives, level < 3 ? 2 : 3)
    assert.ok(next.interval < game.interval)
    game = next
  }
})

test('Practice marks wrong tiles once, allows unlimited attempts and repeats the chosen skill', () => {
  const game = createGame({mode: 'practice', seed: 2, topic: 'fractions', difficulty: 50})
  assert.equal(game.enemies.length, 0)
  const wrong = decoy(game)
  assert.equal(act(game, wrong).type, 'hit')
  assert.equal(game.tiles[wrong].missed, true)
  assert.equal(act(game, wrong).type, 'move')
  assert.equal(game.misses, 1)
  for (let i = 0; i < 5; i++) act(game, decoy(game))
  assert.equal(game.lives, 3)
  assert.equal(tick(game, 100000), null)
  finish(game)
  const next = advance(game, 3)
  assert.equal(next.misses, 0)
  assert.equal(next.topic, 'fractions')
  assert.equal(next.difficulty, 50)
  assert.equal(next.score, game.score)
  assert.match(next.prompt, /fractions/)
})

test('a reveal can free the last match from a puff without costing a life', () => {
  const game = createGame({seed:54})
  while (game.found < game.target - 1) act(game, target(game))
  game.enemies[0] = target(game)
  const revealed = revealMatch(game)
  assert.notEqual(game.enemies[0], revealed)
  assert.ok(game.enemies[0] >= 0)
  assert.equal(act(game,revealed).type,'munch')
  assert.equal(game.lives, 3)
  assert.equal(stars(game), 2)
})

test('Daily deals the same three boards for a UTC day, carrying lives and score', () => {
  let game = createGame({mode:'daily', day:19000})
  let replay = createGame({mode:'daily', day:19000})
  assert.notDeepEqual(game.tiles, createGame({mode:'daily', day:19001}).tiles)
  act(game, decoy(game))
  for (let i=0; i<3; i++) {
    assert.equal(game.world, i)
    assert.equal(game.lives, 2)
    if (i) assert.deepEqual(game.tiles, replay.tiles)
    assert.equal(game.prompt, replay.prompt)
    finish(game)
    finish(replay)
    const score = game.score
    if (i === 2) break
    game = advance(game)
    replay = advance(replay)
    assert.equal(game.score, score)
  }
})

test('each scored subject stays on topic through all difficulty tiers', () => {
  for (const {id} of TOPICS) {
    let game = createGame({mode:id, seed:9})
    act(game,decoy(game))
    for (let n=1; n<=15; n++) {
      const difficulty = Math.min(60, (n-1) * 5 + 1)
      assert.equal(game.mode,id)
      assert.equal(game.prompt,generate({level:difficulty,topic:id,seed:game.seed}).prompt)
      assert.equal(game.world,worldFor(difficulty))
      assert.equal(game.lives,n<=3?2:3)
      assert.ok(game.enemies.length > 0)
      finish(game)
      const next = advance(game,n+30)
      assert.equal(next.score,game.score)
      assert.ok(next.interval <= game.interval)
      game = next
    }
  }
})

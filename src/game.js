import {generate, TOPICS} from './math.js'

export const OTHER_MODES = {
  adventure: {name: 'Adventure', icon: 'flag', about: 'Explore 60 levels across three worlds. Earn up to three stars on every board.'},
  sprint: {name: 'Sprint', icon: 'clock', about: 'Score as much as you can in 60 seconds. Each miss costs five seconds.'},
  daily: {name: 'Daily', icon: 'calendar', about: 'Three boards, three hearts. A new trip across all three worlds every day.'},
  endless: {name: 'Endless', icon: 'infinity', about: 'Survive faster foes and harder boards. Recover a heart every three boards.'},
  practice: {name: 'Practice', icon: 'book', about: 'Pick a skill and difficulty. Unlimited tries, no foes and no clock.'},
}
// The same topic ids power scored runs and the untimed Practice selector.
export const SUBJECTS = TOPICS.map(t => t.id)
export const MODES = {...OTHER_MODES, ...Object.fromEntries(TOPICS.map(t => [t.id, t]))}
export const WORLDS = [
  {name: 'Sprout Valley', image: 'valley'},
  {name: 'Coral Cove', image: 'coast'},
  {name: 'Starfall Peak', image: 'summit'},
]
export const worldFor = level => Math.min(2, Math.floor((level - 1) / 20))
export const freshSeed = () => Math.floor(Math.random() * 0x100000000)
export const today = () => Math.floor(Date.now() / 86400000)
export const allowsHints = mode => mode !== 'sprint' && mode !== 'daily'
export const COLS = 6
export const ROWS = 5

export function step(index, dx, dy) {
  const x = index % COLS + dx
  const y = Math.floor(index / COLS) + dy
  return x < 0 || x >= COLS || y < 0 || y >= ROWS ? index : y * COLS + x
}

function distance(a, b) {
  return Math.abs(a % COLS - b % COLS) + Math.abs(Math.floor(a / COLS) - Math.floor(b / COLS))
}

function deal(game) {
  if (game.mode === 'daily') {
    // Derive a different rule and board per world, fixed until midnight UTC.
    game.seed = (Math.imul(game.day, 2654435761) + game.level * 7919) >>> 0
  }
  const {mode, level, seed} = game
  let difficulty = level
  let topic = game.topic
  if (SUBJECTS.includes(mode)) {
    difficulty = Math.min(60, (level - 1) * 5 + 1)
    topic = mode
  } else if (mode === 'endless') {
    difficulty = Math.min(60, level * 3 - 2)
    topic = TOPICS[seed % TOPICS.length].id
  } else if (mode === 'sprint') {
    difficulty = Math.min(30, level * 4 - 3)
    topic = ['multiples', 'addition', 'parity', 'subtraction', 'comparison'][(level - 1) % 5]
  } else if (mode === 'daily') {
    difficulty = (level - 1) * 20 + 1 + (seed % 20)
  } else if (mode === 'practice') {
    difficulty = game.difficulty
  }
  const {tiles, ...goal} = generate({level: difficulty, topic, seed})
  const enemies = []
  if (mode !== 'practice' && mode !== 'sprint') {
    const positions = [10, 28, 5, 23, 24, 0, 11, 17, 29, 4, 22, 18, 3, 21, 6, 1, 2, 9, 15, 20, 25, 26, 27]
    const count = difficulty < 21 ? 1 : 2
    for (const i of positions) {
      if (tiles[i].correct || enemies.some(e => distance(e, i) < 3)) continue
      // Each starting perch replaces a decoy, never a target.
      enemies.push(i)
      tiles[i] = null
      if (enemies.length === count) break
    }
  }
  const interval = Math.max(1400, 3800 - difficulty * 40)
  return Object.assign(game, {
    ...goal, tiles, enemies, interval, untilMove: interval, warning: false, world:worldFor(difficulty),
    player: 13, started: mode === 'sprint', status: 'playing',
    target: tiles.filter(t => t?.correct).length, found: 0, misses: 0,
    hinted: false, shield: false, combo: 0,
  })
}

export function createGame({mode = 'adventure', level = 1, seed = freshSeed(), difficulty = 1, topic = null, day = today()} = {}) {
  return deal({mode, level, seed, day, difficulty, topic, lives: 3, score: 0, time: 60000, total: 0})
}

export function advance(game, seed = freshSeed()) {
  if (game.mode === 'adventure') return createGame({level: game.level + 1, seed})
  const heal = (game.mode === 'endless' || SUBJECTS.includes(game.mode)) && game.level % 3 === 0
  const lives = heal ? Math.min(3, game.lives + 1) : game.lives
  return deal({...game, lives, seed, level: game.level + 1})
}

export function stars(game) {
  return Math.max(1, game.lives - Number(game.hinted))
}

function hit(game, enemy = false) {
  game.combo = 0
  if (enemy && game.shield) {
    game.shield = false
    return {type: 'block'}
  }
  game.misses++
  if (game.mode === 'sprint') {
    game.time = Math.max(0, game.time - 5000)
    if (!game.time) game.status = 'over'
  } else if (game.mode !== 'practice' && --game.lives <= 0) {
    game.status = 'over'
  }
  return {type: 'hit', enemy}
}

function collide(game, index) {
  const corners = [0, 5, 24, 29].filter(i => !game.enemies.includes(i))
  corners.sort((a, b) => distance(game.player, b) - distance(game.player, a))
  game.enemies[index] = corners[0]
  game.untilMove = game.interval
  game.warning = false
  return hit(game, true)
}

// A tap combines movement and eating. Walking onto a number with the keyboard
// only selects it, so paths through decoys are safe.
export function act(game, index, eat = true) {
  if (game.status !== 'playing' || index < 0 || index >= game.tiles.length) return null
  game.started = true
  game.player = index
  const enemy = game.enemies.indexOf(index)
  if (enemy !== -1) return collide(game, enemy)
  const tile = game.tiles[index]
  if (!eat || !tile || tile.missed) return {type: 'move'}
  if (!tile.correct) {
    tile.missed = true
    return hit(game)
  }
  game.tiles[index] = null
  game.found++
  game.total++
  game.combo++
  const points = 100 + Math.min(5, game.combo - 1) * 20
  game.score += points
  const shield = game.enemies.length > 0 && game.combo % 4 === 0 && !game.shield
  if (shield) game.shield = true
  if (game.found === game.target) game.status = 'won'
  return {type: 'munch', points, shield}
}

export function tick(game, ms, random = Math.random) {
  if (!game.started || game.status !== 'playing') return null
  if (game.mode === 'sprint') {
    game.time = Math.max(0, game.time - ms)
    if (!game.time) {
      game.status = 'over'
      return {type: 'timeout'}
    }
  }
  if (!game.enemies.length) return null
  game.untilMove -= ms
  if (game.untilMove > 0) {
    if (!game.warning && game.untilMove < 800 && game.enemies.some(i => distance(i, game.player) === 1)) {
      game.warning = true
      return {type: 'warning'}
    }
    return null
  }
  game.warning = false
  game.untilMove = game.interval
  for (let n = 0; n < game.enemies.length; n++) {
    const from = game.enemies[n]
    const options = [[1,0], [-1,0], [0,1], [0,-1]].map(([dx,dy]) => step(from, dx, dy))
      .filter(i => !game.enemies.includes(i))
    const closer = options.filter(i => distance(i, game.player) < distance(from, game.player))
    const moves = closer.length && random() < 0.5 ? closer : options
    const to = moves[Math.floor(random() * moves.length)]
    if (to === game.player) return collide(game, n)
    game.enemies[n] = to
  }
  return {type: 'foe'}
}

// A hint should never point the player directly at a hazard. If every
// remaining target is occupied, send the puff to an empty perch first.
export function revealMatch(game) {
  const safe = game.tiles.findIndex((t,i) => t?.correct && !game.enemies.includes(i))
  game.hinted = true
  if (safe !== -1) return safe
  const index = game.tiles.findIndex(t => t?.correct)
  const foe = game.enemies.indexOf(index)
  if (foe !== -1) {
    game.enemies[foe] = game.tiles.findIndex((tile,i) =>
      !tile && i !== game.player && !game.enemies.includes(i))
    game.untilMove = game.interval
    game.warning = false
  }
  return index
}

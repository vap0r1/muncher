// Each chapter ends with all four operations on one board. Campaign goals
// stay fixed on replay, but the seed can deal different tiles for that goal.
export const TOPICS = [
  { id: 'addition', name: 'Addition' },
  { id: 'subtraction', name: 'Subtraction' },
  { id: 'multiplication', name: 'Multiplication' },
  { id: 'division', name: 'Division' },
  { id: 'primes', name: 'Primes' },
  { id: 'multiples', name: 'Multiples' },
  { id: 'factors', name: 'Factors' },
  { id: 'parity', name: 'Even & odd' },
  { id: 'comparison', name: 'Comparison' },
  { id: 'fractions', name: 'Fractions' },
  { id: 'squares', name: 'Squares' },
  { id: 'mixed', name: 'Mixed math' },
]

const campaign = [
  ['multiples', 3], ['parity', 'even'], ['addition', 10], ['comparison', '<', 18],
  ['subtraction', 5], ['multiples', 5], ['parity', 'odd'], ['addition', 12],
  ['comparison', '>', 24], ['mixed', 6],

  ['multiples', 4], ['subtraction', 8], ['factors', 24], ['addition', 15],
  ['primes'], ['division', 3], ['multiplication', 24], ['parity', 'even'],
  ['comparison', '<', 42], ['mixed', 10],

  ['squares'], ['addition', 20], ['multiples', 6], ['primes'], ['fractions', 1, 2],
  ['multiplication', 36], ['division', 4], ['comparison', '>', 50],
  ['factors', 36], ['mixed', 12],

  ['multiples', 7], ['fractions', 1, 3], ['subtraction', 17], ['squares'],
  ['division', 6], ['multiplication', 48], ['primes'], ['addition', 32],
  ['factors', 60], ['mixed', 18],

  ['multiples', 9], ['factors', 72], ['fractions', 3, 4], ['comparison', '<', 135],
  ['division', 8], ['subtraction', 29], ['primes'], ['squares'],
  ['multiplication', 96], ['mixed', 24],

  ['division', 12], ['multiples', 13], ['addition', 63], ['fractions', 3, 5],
  ['squares'], ['factors', 144], ['subtraction', 52], ['primes'],
  ['multiplication', 180], ['mixed', 36],
]

export const LEVEL_COUNT = campaign.length

// Mulberry32. A local stream lets a daily board be replayed on another device.
function randomInt(seed) {
  return limit => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = seed
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return Math.floor(((t ^ (t >>> 14)) >>> 0) / 4294967296 * limit)
  }
}

function shuffle(items, random) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = random(i + 1)
    const tmp = items[i]
    items[i] = items[j]
    items[j] = tmp
  }
  return items
}

// Practice goals use a rolling window so even neighboring difficulty settings
// overlap. The products have enough distinct factor pairs for a full puzzle.
function practice(topic, tier, random) {
  const pick = values => values[tier + random(3)]
  switch (topic) {
    case 'multiples': return [topic, pick([2, 3, 5, 4, 6, 7, 9, 12])]
    case 'factors':
    case 'multiplication': return [topic, pick([24, 36, 48, 60, 72, 96, 120, 180])]
    case 'parity': return [topic, random(2) ? 'even' : 'odd']
    case 'addition': return [topic, 10 + tier * tier * 2 + random(6)]
    case 'subtraction': return [topic, 3 + tier * tier * 2 + random(7)]
    case 'division': return [topic, 2 + tier * 2 + random(3)]
    case 'comparison': return [topic, random(2) ? '>' : '<', 23 + tier * tier * 5 + random(18)]
    case 'fractions': return [topic, ...pick([[1, 2], [1, 3], [1, 4], [2, 3], [3, 4], [2, 5], [4, 7], [5, 8]])]
    case 'mixed': return [topic, pick([6, 8, 10, 12, 15, 18, 24, 36])]
    case 'primes':
    case 'squares': return [topic]
    default: throw new RangeError('Unknown topic: ' + topic)
  }
}

function instructions([topic, n, k]) {
  const goal = (prefix, value, explanation) => ({
    prompt: 'Munch ' + prefix + value,
    highlight: String(value),
    explanation,
  })
  switch (topic) {
    case 'multiples': return goal('multiples of ', n, `Count by ${n}s. Start with ${n}, ${2 * n}, ${3 * n} and keep adding ${n}.`)
    case 'factors': return goal('factors of ', n, `Find numbers that divide ${n} evenly. For example, 2 × ${n / 2} = ${n}, so 2 and ${n / 2} are both factors.`)
    case 'primes': return goal('', 'prime numbers', 'A prime has exactly two factors, 1 and itself. The first primes are 2, 3, 5 and 7. Skip 1.')
    case 'parity': return goal('', n + ' numbers', n === 'odd' ? 'Odd numbers end in 1, 3, 5, 7 or 9.' : 'Even numbers end in 0, 2, 4, 6 or 8.')
    case 'addition': return goal('sums of ', n, `Add the two numbers. Keep the pairs that make ${n}, like ${n - 3} + 3.`)
    case 'subtraction': return goal('differences of ', n, `Take the second number away from the first. Look for a difference of ${n}, like ${n + 4} − 4.`)
    case 'multiplication': return goal('products of ', n, `Multiply the pair. Choose the ones that make ${n}, like 3 × ${n / 3}.`)
    case 'division': return goal('quotients of ', n, `Divide the first number by the second. For example, ${n * 3} ÷ 3 gives ${n}.`)
    case 'comparison': return goal('numbers ', n + ' ' + k, `Pick numbers strictly ${n === '<' ? 'smaller' : 'larger'} than ${k}. Skip ${k} itself.`)
    case 'fractions': return goal('fractions = ', n + '/' + k, `Multiply the top and bottom of ${n}/${k} by the same number, like ${n * 2}/${k * 2}.`)
    case 'squares': return goal('', 'perfect squares', 'A square is a number times itself. The first few are 1, 4, 9, 16 and 25.')
    case 'mixed': return goal('answers of ', n, `Check each sign. Add, subtract, multiply or divide to get ${n}.`)
  }
}

export function describe(level = 1) {
  return instructions(campaign[level - 1])
}

function prime(n) {
  if (n < 2) return false
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false
  return true
}

// Build distinct valid and invalid candidates separately. This avoids random
// retry loops on goals with few solutions, such as factors of 24.
function candidates(topic, n, k, tier) {
  const good = []
  const bad = []
  function add(label, correct) {
    if (String(label).length <= 5) (correct ? good : bad).push(String(label))
  }
  function numbers(min, max, check) {
    for (let i = min; i <= max; i++) add(i, check(i))
  }
  switch (topic) {
    case 'multiples':
      numbers(1, Math.max(42, n * (12 + tier * 2)), i => i % n === 0)
      break
    case 'factors':
      numbers(1, Math.max(n, 36), i => n % i === 0)
      break
    case 'primes':
      numbers(1, 40 + tier * tier * 5, prime)
      break
    case 'parity':
      numbers(1, 44 + tier * tier * 22, i => i % 2 === Number(n === 'odd'))
      break
    case 'comparison':
      numbers(Math.max(1, k - 25), k + 25, i => n === '<' ? i < k : i > k)
      break
    case 'squares':
      numbers(1, (11 + tier * 3) ** 2, i => Number.isInteger(Math.sqrt(i)))
      break
    case 'fractions':
      // Include close misses on either side of the target, using exact
      // integer cross-products rather than comparing rounded decimals.
      for (let d = 2; d <= Math.min(99, k * (12 + tier)); d++) {
        const middle = Math.floor(d * n / k)
        for (let a = Math.max(1, middle - 2); a <= Math.min(d - 1, middle + 2); a++) {
          add(a + '/' + d, a * k === n * d)
        }
      }
      break
    case 'addition':
    case 'subtraction':
    case 'division':
      for (let answer = Math.max(1, n - 4); answer <= n + 4; answer++) {
        const limit = topic === 'addition' ? answer - 1 : 12 + tier * 4
        for (let b = 1; b <= limit; b++) {
          if (topic === 'addition') add(answer - b + '+' + b, answer === n)
          if (topic === 'subtraction') add(answer + b + '−' + b, answer === n)
          if (topic === 'division') add(answer * b + '÷' + b, answer === n)
        }
      }
      break
    case 'multiplication':
      for (let a = 1; a <= Math.min(99, n); a++) {
        if (n % a !== 0) continue
        const b = n / a
        for (let value = Math.max(1, b - 3); value <= b + 3; value++) {
          add(a + '×' + value, value === b)
        }
      }
      break
  }
  return { good, bad }
}

export function generate({ level = 1, topic = null, seed = 1 } = {}) {
  const random = randomInt(seed)
  const stage = Math.min(LEVEL_COUNT, Math.max(1, Math.floor(level)))
  const tier = Math.floor((stage - 1) / 10)
  const rule = topic ? practice(topic, tier, random) : campaign[stage - 1]
  const [kind, n, k] = rule
  const mix = kind === 'mixed'
  const kinds = mix ? shuffle(['addition', 'subtraction', 'multiplication', 'division'], random) : [kind]
  const target = 8 + Math.floor((stage - 1) / 15) + Number(mix)
  const tiles = []
  // Split both groups evenly across operators for a mixed challenge.
  for (let i = 0; i < kinds.length; i++) {
    const { good, bad } = candidates(kinds[i], n, k, tier)
    const size = Math.floor((29 + i) / kinds.length)
    const count = Math.min(good.length, Math.floor((target + i) / kinds.length))
    for (const label of shuffle(good, random).slice(0, count)) tiles.push({ label, correct: true })
    for (const label of shuffle(bad, random).slice(0, size - count)) tiles.push({ label, correct: false })
  }
  shuffle(tiles, random)
  tiles.splice(13, 0, null)
  return { ...instructions(rule), tiles }
}

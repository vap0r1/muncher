import assert from 'node:assert/strict'


// Solve each board using only what a player sees. This catches mislabeled
// prompts, incorrect arithmetic and incorrect flags on distractor tiles.
export function solve(prompt, label) {
  const n = Number(label)
  const target = Number(prompt.split(' ').at(-1))
  if (prompt.startsWith('Munch multiples of ')) return n % target === 0
  if (prompt.startsWith('Munch factors of ')) return target % n === 0
  if (prompt === 'Munch odd numbers') return n % 2 === 1
  if (prompt === 'Munch even numbers') return n % 2 === 0
  if (prompt === 'Munch perfect squares') return Math.round(Math.sqrt(n)) ** 2 === n
  if (prompt === 'Munch prime numbers') {
    for (let d = n - 1; d > 1; d--) if (n % d === 0) return false
    return n > 1
  }
  if (prompt.startsWith('Munch numbers < ')) return n < target
  if (prompt.startsWith('Munch numbers > ')) return n > target
  if (prompt.startsWith('Munch fractions = ')) {
    const [a, b] = label.split('/').map(Number)
    const [num, denom] = prompt.split(' ').at(-1).split('/').map(Number)
    assert.ok(a > 0 && a < b)
    return a / b === num / denom
  }
  const [, left, symbol, right] = label.match(/^(\d+)([+−×÷])(\d+)$/)
  const a = Number(left)
  const b = Number(right)
  const names = { '+': 'sums', '−': 'differences', '×': 'products', '÷': 'quotients' }
  assert.ok(prompt === `Munch ${names[symbol]} of ${target}` || prompt === `Munch answers of ${target}`)
  const value = { '+': a + b, '−': a - b, '×': a * b, '÷': a / b }[symbol]
  assert.ok(Number.isInteger(value) && value > 0)
  return value === target
}

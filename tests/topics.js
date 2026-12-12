import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {TOPICS} from '../src/math.js'
import {solve} from './solve.js'

const primary = ['addition', 'subtraction', 'multiplication', 'division', 'primes']
const goals = {
  addition: /^Munch sums of /,
  subtraction: /^Munch differences of /,
  multiplication: /^Munch products of /,
  division: /^Munch quotients of /,
  primes: /^Munch prime numbers$/,
  parity: /^Munch (even|odd) numbers$/,
  multiples: /^Munch multiples of /,
  factors: /^Munch factors of /,
  comparison: /^Munch numbers [<>] /,
  fractions: /^Munch fractions = /,
  squares: /^Munch perfect squares$/,
  mixed: /^Munch answers of /,
}

const portable = Boolean(process.env.PORTABLE)
const server = portable ? null : await createServer({server:{host:'127.0.0.1',port:5175}, logLevel:'error'})
const browser = await chromium.launch({executablePath: process.env.CHROMIUM || '/usr/bin/chromium'})
const page = await browser.newPage({hasTouch:true})
page.setDefaultTimeout(5000)
const errors = []
page.on('pageerror', e => errors.push(e.message))
page.on('response', res => { if (res.status() >= 400) errors.push(res.url()) })
const choice = id => page.locator(`[data-action="choose"][data-id="${id}"]:visible`)
const action = id => page.locator(`dialog[open] [data-action="${id}"]`).click()
const text = selector => page.locator(selector).textContent()
const lives = () => page.locator('#lives .stat-value').getAttribute('aria-label')

async function checkPicker(width, height) {
  await page.setViewportSize({width,height})
  await choice('addition').waitFor()
  await page.evaluate(() => document.fonts.ready)
  for (const id of primary) {
    const available = await choice(id).evaluate(button => {
      const r = button.getBoundingClientRect()
      const center = document.elementFromPoint(r.x + r.width/2, r.y + r.height/2)
      return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight &&
        r.height >= 40 && button.contains(center) && !button.disabled
    })
    assert.ok(available, `${id} should be immediately selectable at ${width}×${height}`)
  }
}

async function checkBoard({id,name}, board, hearts) {
  assert.equal((await text('#mode')).trim(), name)
  assert.equal(Number(await text('#level .stat-value')), board)
  assert.equal(await lives(), hearts + ' lives')
  assert.ok(await page.locator('.enemy').count(), 'Expected an arcade game with enemies')
  const rule = await text('#goal')
  assert.match(rule, goals[id])
  const labels = await page.locator('.tile>span').allTextContents()
  const matches = [], misses = []
  labels.forEach((label,i) => {
    if (label) (solve(rule,label) ? matches : misses).push(i)
  })
  assert.ok(matches.length > 0 && misses.length > 0)
  assert.equal(await text('#count'), '0/' + matches.length)
  return {matches,misses}
}

try {
  if (portable) {
    await page.route('**/*', route => {
      if (route.request().url() === 'https://game.test/') return route.fulfill({path:'portable/index.html',contentType:'text/html'})
      errors.push(route.request().url())
      return route.abort()
    })
    await page.goto('https://game.test/')
  } else {
    await server.listen()
    await page.goto(server.resolvedUrls.local[0])
  }
  await checkPicker(1280,720)
  await checkPicker(375,667)
  for (const topic of TOPICS) {
    const mobile = primary.includes(topic.id)
    await page.setViewportSize(mobile ? {width:375,height:667} : {width:1280,height:720})
    const button = choice(topic.id)
    assert.ok((await button.innerText()).includes(topic.name))
    if (mobile) await button.tap()
    else await button.click()

    const {matches,misses} = await checkBoard(topic,1,3)
    const tiles = page.locator('.tile')
    await tiles.nth(misses[0]).tap()
    assert.equal(await lives(), '2 lives')
    for (const i of matches) await tiles.nth(i).click()
    await page.locator('dialog.result[open]').waitFor()
    const score = Number(await text('#points'))
    assert.ok(score > 0)
    await action('advance')
    await checkBoard(topic,2,2)
    assert.equal(Number(await text('#points')),score)
    await page.keyboard.press('p')
    assert.ok((await text('dialog[open]')).includes(topic.name))
    await action('retry')
    await checkBoard(topic,1,3)
    assert.equal(Number(await text('#points')),0)
    await page.locator('.mode').click()
    console.log(topic.name + ' passed')
  }
  await choice('adventure').click()
  await page.locator('dialog[open] [data-action="level"][data-level="1"]').waitFor()
  assert.deepEqual(errors,[])
  console.log('Topic selection, progression, restart and Adventure access passed')
} finally {
  await browser.close()
  await server?.close()
}

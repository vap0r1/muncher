import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { strict as assert } from 'node:assert'
import { solve } from './solve.js'
import { TOPICS, describe } from '../src/math.js'

const server = await createServer({server:{host:'127.0.0.1', port:5174}, logLevel:'error'})
await server.listen()
const browser = await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
const errors = []
const page = await browser.newPage({viewport:{width:1280,height:720},hasTouch:true})
const text = query => page.locator(query).textContent()
const action = name => page.locator('[data-action="'+name+'"]:visible').last().click()
const press = key => page.keyboard.press(key)
const goal = () => text('#goal')
const count = () => text('#count')
const tile = i => page.locator('.tile').nth(i)
const result = async title => {
  await page.locator('dialog.result[open]').waitFor()
  assert.equal(await text('#dialog-title'),title)
}
const selectMode = async mode => {
  await action('modes')
  await page.click('[data-id="'+mode+'"]')
}
async function find(correct) {
  const rule = await goal()
  const labels = await page.locator('.tile>span').allTextContents()
  return labels.flatMap((label,i) => label && solve(rule,label) === correct ? [i] : [])
}
async function clear() {
  const targets = await find(true)
  const [found,total] = (await count()).split('/').map(Number)
  assert.equal(total - found,targets.length)
  for (const i of targets) await tile(i).click()
}
async function fits() {
  const overflow = await page.evaluate(() => {
    const issues = []
    const {innerWidth:w,innerHeight:h} = window
    for (const el of document.querySelectorAll('.tile>span,#goal,main,footer,.stat-value,.mode')) {
      const r = el.getBoundingClientRect()
      if (r.left < 0 || r.right > w+1 || r.bottom > h+1 ||
        (el.matches('.tile>span') && r.width > el.parentNode.clientWidth+1)) issues.push(el.textContent.slice(0,25))
    }
    return issues
  })
  assert.deepEqual(overflow,[], 'Layout overflow at '+JSON.stringify(page.viewportSize())+': '+overflow)
}
page.on('pageerror', error => errors.push(error.message))
page.on('response', res => {if (res.status() >= 400) errors.push(res.url())})
page.setDefaultTimeout(5000)
try {
  if (process.env.PORTABLE) {
    await page.route('**/*', route => {
      if (route.request().url() === 'https://game.test/') return route.fulfill({path:'portable/index.html', contentType:'text/html'})
      errors.push(route.request().url())
      return route.abort()
    })
    await page.goto('https://game.test/')
  } else await page.goto(server.resolvedUrls.local[0])
  await page.click('[data-id=adventure]')
  await page.click('.levels .gold')
  await page.waitForSelector('.player')
  await page.evaluate(() => document.fonts.ready)
  await fits()
  await press('ArrowRight')
  assert.equal(await text('.player>span'), '24')
  assert.equal(await count(),'0/8')
  await press('Space')
  assert.equal(await count(),'1/8')
  await press('p')
  assert.equal(await text('#dialog-title'),'Paused')
  await press('p')
  await action('hint')
  await action('reveal')
  await page.locator('.hinted').tap()
  assert.equal(await count(),'2/8')
  await page.locator('.enemy').click()
  for (const i of (await find(false)).slice(0,2)) await tile(i).click()
  await result('Game over')
  await action('retry')
  assert.equal(await count(),'0/8')
  await action('settings')
  await page.click('[data-key="reduced"]')
  await page.click('[data-key="music"]')
  await action('close')
  await action('sound')
  await action('help')
  await press('Escape')
  await action('levels')
  assert.equal(await page.locator('.levels button.frame:disabled').count(),19)
  await action('next')
  assert.equal(await text('.world strong'),'Coral Cove')
  await action('close')
  console.log('Keyboard, touch, pause, hint, damage, retry, settings and level locks passed')
  for (let level=1;level<=60;level++) {
    if (level===21) await page.setViewportSize({width:390,height:844})
    if (level===41) await page.setViewportSize({width:1440,height:900})
    if (level===2) {
      await page.reload()
      await page.click('[data-id=adventure]')
      await page.click('.levels .gold')
      await page.waitForSelector('.player')
      assert.equal(await page.locator('[data-action=sound]').getAttribute('aria-label'),'Enable sound')
    }
    assert.equal(await goal(),describe(level).prompt)
    await fits()
    await clear()
    await result(level===60?'Quest complete!':'Level clear!')
    assert.equal(await page.locator('.reward .stars .empty').count(),0)
    if (level%10===0) console.log('Cleared '+level+' Adventure levels')
    if (level!==60) await action('advance')
  }
  assert.match(await text('dialog'),/180 \/ 180/)
  await selectMode('daily')
  const daily = await page.locator('.tile>span').allTextContents()
  for (let i=1; i<=3; i++) {
    assert.equal(await text('#level .stat-value'),i+'/3')
    await clear()
    await result(i===3?'Daily complete!':'Board clear!')
    if(i<3) await action('advance')
  }
  await action('retry')
  assert.deepEqual(await page.locator('.tile>span').allTextContents(), daily)
  console.log('Daily and replay passed')
  await selectMode('endless')
  await clear()
  await result('Board clear!')
  const score = await text('#points')
  await action('advance')
  assert.equal(await text('#points'),score)
  await selectMode('sprint')
  await clear()
  assert.match(await goal(),/sums/)
  await action('pause')
  const time = await text('#lives .stat-value')
  await page.waitForTimeout(1100)
  assert.equal(await text('#lives .stat-value'),time)
  await action('close')
  for (const i of (await find(false)).slice(0,12)) await tile(i).click()
  await result('Time’s up!')
  console.log('Endless and Sprint passed')
  await page.setViewportSize({width:360,height:740})
  for(const {id} of TOPICS) {
    await selectMode('practice')
    await page.selectOption('#skill',id)
    await page.selectOption('#difficulty','56')
    await action('startPractice')
    await fits()
    await tile((await find(false))[0]).tap()
    await clear()
    await result('Board clear!')
    await action('advance')
  }
  assert.deepEqual(errors,[])
  console.log('All 12 Practice skills passed with no browser errors')
} catch (error) {
  await page.screenshot({path:'/tmp/munch-quest-failure.png'})
  console.error(errors)
  throw error
} finally {
  await browser.close()
  await server.close()
}

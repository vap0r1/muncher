import {images} from "./images.js"
import {icon} from './art.js'
import {TOPICS, LEVEL_COUNT, describe} from './math.js'
import {MODES, OTHER_MODES, WORLDS, stars, today} from './game.js'

export const pad = n => String(n).padStart(2, '0')
const btn = (action, text, gold = false) => `<button class="frame choice ${gold ? 'gold' : ''}" data-action="${action}">${text}</button>`
const row = (image, text) => `<div class="tip">${image}<p>${text}</p></div>`
const heading = text => `<h2 id="dialog-title">${text}</h2>`
const image = name => `<img class="${name}" src="${images[name]}" alt=""/>`
const starRow = n => `<span class="stars" aria-label="${n} out of 3 stars">${[1,2,3].map(i => `<span class="${n<i?'empty':''}">${icon('star')}</span>`).join('')}</span>`
const closeBtn = '<button class="close" data-action="close" aria-label="Close">' + icon('close') + '</button>'
export const totals = data => Object.values(data.stars).reduce((a,b) => a + b, 0)
export const colors = [{name:'Lime',cost:0},{name:'Aqua',cost:5},{name:'Berry',cost:30},{name:'Peach',cost:75}]
const totalLine = data => `<p class="line">${icon('star')} ${totals(data)} / 180 stars</p>`
const toggle = (key, name, enabled) => `<button class="toggle" role="switch" aria-checked="${enabled}" data-action="toggle" data-key="${key}">${name}<span>${enabled ? 'On' : 'Off'}</span></button>`
const badges = {
  addition: ['+', '#6ddd50'],
  subtraction: ['−', '#ff696b'],
  multiplication: ['×', '#51baff'],
  division: ['÷', '#b489ff'],
  primes: ['7', '#ffb125'],
  multiples: ['×3', '#40deb0'],
  factors: ['2×3', '#ff89b8'],
  parity: ['2 3', '#78a2ff'],
  comparison: ['>', '#aa8aff'],
  fractions: ['1/2', '#ff9951'],
  squares: ['4²', '#76d75e'],
  mixed: ['±', '#4ed4ff'],
}

export function picker(data, home = false) {
  const headingId = home ? 'home-title' : 'dialog-title'
  const subjects = TOPICS.map(({id,name}) => {
    const [symbol, color] = badges[id]
    const best = data.records[id] || 0
    return `<button class="subject" data-action="choose" data-id="${id}" title="${name} · Best score ${best}">
      <span class="symbol" style="color:${color}" aria-hidden="true">${symbol}</span>
      <span>${name}</span></button>`
  }).join('')
  const other = Object.entries(OTHER_MODES).map(([id,m]) => {
    const best = id === 'daily' && data.records.day !== today() ? 0 : data.records[id]
    const about = m.about + (best && id !== 'practice' ? ' Best score ' + best + '.' : '')
    return `<button class="alt-mode" data-action="choose" data-id="${id}" title="${about}">
      ${icon(m.icon)}${m.name}</button>`
  }).join('')
  return `<div class="picker">
    ${home ? '' : closeBtn}
    <div class="picker-title">
      ${image('pip')}${icon('sparkle')}<h2 id="${headingId}">Choose a mode</h2>${icon('sparkle')}${image('foe')}
    </div>
    <div class="subjects">${subjects}</div>
    <div class="more-label">More ways to play</div>
    <div class="other-modes">${other}</div>
    </div>`
}


function levelMenu(data, page) {
  const {name, image} = WORLDS[page]
  return `${heading('Adventure')}<div class="world" style="background-image:url(${images[image]})">
    <button data-action="prev" aria-label="Previous world" ${page === 0?'disabled':''}>${icon('prev')}</button>
    <strong>${name}</strong>
    <button data-action="next" aria-label="Next world" ${page === WORLDS.length-1?'disabled':''}>${icon('next')}</button>
    </div><div class="levels">${Array.from({length:20}, (_,i) => {
      const n = page * 20 + i + 1
      const locked = n > data.unlocked
      return `<button class="frame ${n === data.unlocked ? 'gold' : ''}" data-action="level" data-level="${n}"
        title="Level ${n} · ${locked ? 'Locked' : describe(n).prompt}" ${locked ? 'disabled' : ''}>
        ${pad(n)}${locked ? icon('lock') : starRow(data.stars[n] || 0)}</button>`
    }).join('')}</div>${totalLine(data)}`
}

function results(g, data) {
  const won = g.status === 'won'
  const campaign = g.mode === 'adventure'
  const finale = won && campaign && g.level === LEVEL_COUNT
  const daily = g.mode === 'daily'
  const dailyDone = daily && won && g.level === 3
  const timed = g.mode === 'sprint'
  const title = timed ? 'Time’s up!' : !won ? 'Game over' : finale ? 'Quest complete!' : dailyDone ? 'Daily complete!' : campaign ? 'Level clear!' : 'Board clear!'
  const reward = won && campaign ? starRow(stars(g)) : image(won || timed ? 'pip' : 'foe')
  const record = campaign ? data.high[g.level] : data.records[g.mode]
  const note = timed ? `${g.total} munched in Sprint` : campaign ? `Adventure · Level ${pad(g.level)}` :
    daily ? `Daily · Board ${g.level} of 3` : g.mode === 'practice' ? `${g.found} correct · ${g.misses} missed` : `${MODES[g.mode].name} · Board ${pad(g.level)}`
  return `${heading(title)}<div class="reward">${reward}</div>
    <p>${note}</p><div class="result-score">${icon('star')} ${g.score} points</div>
    ${finale ? totalLine(data) : g.mode === 'practice' ? '' : `<p>Best score &nbsp; ${record || 0}</p>`}
    ${g.unlock ? `<p class="records">${g.unlock}</p>` : ''}
    <div class="choices">
    ${won && !finale && !dailyDone ? btn('advance', (campaign ? 'Next level' : 'Next board') + icon('next'), true) : ''}
    ${finale ? btn('levels', 'View all levels', true) : ''}
    ${!won || campaign || dailyDone ? btn('retry', icon('restart') + (campaign ? 'Replay level' : 'Play again'), !won || dailyDone) : ''}
    ${btn('modes', icon('pad') + 'Game modes')}</div>`
}

export function screen(name, g, data, page) {
  const adventure = g.mode === 'adventure'
  switch (name) {
    case 'result': return results(g, data)
    case 'levels': return closeBtn + levelMenu(data, page)
    case 'modes': return picker(data)
    case 'practice': return closeBtn + heading('Practice') + `
      <label>Skill<select id="skill">${TOPICS.map(t => `<option value="${t.id}" ${g.topic===t.id?'selected':''}>${t.name}</option>`).join('')}</select></label>
      <label>Difficulty<select id="difficulty">${['Easy','Medium','Hard'].map((s,i) => `<option value="${[1,26,56][i]}" ${g.difficulty===[1,26,56][i]?'selected':''}>${s}</option>`).join('')}</select></label>
      <div class="choices">${btn('startPractice', icon('play') + 'Start practice', true)}${btn('modes','Game modes')}</div>`
    case 'pause': return closeBtn + heading('Paused') + `
      <p>${MODES[g.mode].name} · ${adventure ? 'Level' : 'Board'} ${pad(g.level)}</p>
      <div class="choices">${btn('close',icon('play')+'Resume',true)}
      ${btn('retry', icon('restart') + (adventure?'Restart level':'Restart run'))}
      ${btn('modes',icon('pad')+'Game modes')}${btn('help',icon('help')+'How to play')}</div>`
    case 'settings': return closeBtn + heading('Settings') +
      toggle('sound','Sound',data.sound) + toggle('music','Music',data.music) +
      toggle('reduced','Reduce motion',data.reduced) +
      `<label>Pip’s color<select id="color">${colors.map(({name,cost},i) =>
        `<option value="${i}" ${i===data.color?'selected':''} ${totals(data)<cost?'disabled':''}>${name}${i ? ' · '+cost+' stars' : ''}</option>`).join('')}</select></label>` + totalLine(data) +
      btn('close','Done',true)
    case 'hint': return closeBtn + heading('Math hint') + `
      <div class="reward">${icon('bulb')}</div><p>${g.explanation}</p>
      <div class="choices">${btn('reveal', 'Highlight a match', true)}
      ${adventure ? '<small>Highlighting costs one star on this level, down to a minimum of one.</small>' : ''}
      ${btn('close','Back to game')}</div>`
    case 'help': return closeBtn + heading('How to play') +
      row(image('pip'), 'Help Pip eat every tile that matches the rule. Tap or click to hop and munch in one go.') +
      row(icon('pad'), 'Pick one topic to play harder boards of the same skill. Every third clear restores a missing heart. Choose Practice for unlimited tries.') +
      row(icon('right'), 'Use the arrows or WASD to move, then Space or Enter to munch. Press P to pause or H for a hint.') +
      row(image('foe'), 'Dodge the purple puffs. In games with hearts, you lose one for touching a puff or eating a wrong tile.') +
      row(icon('star'), 'Four correct bites in a row give Pip a shield against one puff. Finish an Adventure level with all three hearts and no reveals to earn three stars.') +
      btn('close', 'Got it!', true)
  }
}

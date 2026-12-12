import {images} from "./images.js"
import '@fontsource/jersey-10/latin-400.css'
import '@fontsource-variable/nunito'
import './style.css'
import {MODES, WORLDS, worldFor, step, act, revealMatch, tick, createGame, advance, stars, allowsHints} from './game.js'
import {LEVEL_COUNT} from './math.js'
import {icon, logo} from './art.js'
import {AudioPlayer} from './audio.js'
import {screen, picker, pad, totals, colors} from './screens.js'

const $ = selector => document.querySelector(selector)
const dialog = $('dialog')
const home = $('#home')
const favicon = document.createElement("link")
favicon.rel = "icon"
favicon.href = images.pip
document.head.append(favicon)
const audio = new AudioPlayer()
const storageKey = 'munch-quest-v1'
const data = {
  stars:{}, high:{}, records:{}, unlocked:1, sound:true, music:false, color:0,
  reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
}
try {
  const save = JSON.parse(localStorage.getItem(storageKey))
  if (save) {
    for (const key of ['sound','music','reduced']) if (typeof save[key] === 'boolean') data[key] = save[key]
    if ([0,1,2,3].includes(save.color)) data.color = save.color
    for (const key of ['stars','high','records']) {
      for (const [id,n] of Object.entries(save[key] ?? {})) {
        if (Number.isSafeInteger(n) && n > 0) data[key][id] = n
      }
    }
    while (data.stars[data.unlocked] && data.unlocked < LEVEL_COUNT) data.unlocked++
  }
} catch { /* Private browsing may disable storage. */ }
function save() {
  try { localStorage.setItem(storageKey, JSON.stringify(data)) } catch { /* Playable in memory. */ }
}

const first = level => createGame({level, seed: level === 1 && !data.stars[1] ? 54 : undefined})
let game = first(data.unlocked)
let menu = ''
let page = 0
let reveal = -1
let lastTick = performance.now()
let finishTimer

$('#logo').innerHTML = logo()
for (const el of document.querySelectorAll('[data-icon]')) el.innerHTML = icon(el.dataset.icon)
const cells = game.tiles.map((_,i) => {
  const cell = document.createElement('button')
  cell.className = 'tile'
  cell.dataset.index = i
  cell.tabIndex = -1
  cell.innerHTML = '<span></span>'
  $('#tiles').append(cell)
  return cell
})
const sprite = name => {
  const img = new Image()
  img.src = images[name]
  img.alt = ''
  img.className = 'sprite ' + name
  img.draggable = false
  return img
}
const pip = sprite('pip')
const foes = [sprite('foe'),sprite('foe')]

function settings() {
  audio.setSound(data.sound)
  audio.setMusic(data.music)
  const sound = $('[data-action=sound]')
  sound.innerHTML = icon(data.sound?'sound':'mute')
  sound.title = data.sound?'Mute sound':'Enable sound'
  sound.setAttribute('aria-label', sound.title)
  document.body.classList.toggle('reduced', data.reduced)
  document.documentElement.style.setProperty('--hue', [0,95,220,300][data.color] + 'deg')
}

function show(name, focus) {
  if (name === 'modes' && home.isConnected) return close()
  menu = name
  audio.pause(true)
  dialog.className = 'frame ' + name
  dialog.innerHTML = screen(name, game, data, page)
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  const firstButton = dialog.querySelector(focus || '.gold, .subject, select, .toggle')
  firstButton?.focus({preventScroll:true})
}

function close() {
  if (menu !== 'result' && game.status !== 'playing') return show('result')
  menu = ''
  dialog.close()
  dialog.replaceChildren()
  lastTick = performance.now()
  audio.pause(document.hidden)
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
}

function start(next) {
  clearTimeout(finishTimer)
  home.remove()
  $('main').hidden = false
  game = next
  reveal = -1
  close()
  render()
  audio.play('start')
}

function renderClock() {
  const time = Math.ceil(game.time / 1000)
  const clock = $('#lives .stat-value')
  clock.textContent = Math.floor(time / 60) + ':' + pad(time % 60)
  clock.classList.toggle('urgent', time <= 10)
}

function render() {
  const g = game
  const campaign = g.mode === 'adventure'
  const timed = g.mode === 'sprint'
  const practice = g.mode === 'practice'
  $('#scene').style.backgroundImage = 'url('+images[WORLDS[g.world].image]+')'
  $('#mode').textContent = MODES[g.mode].name
  $('.mode').classList.toggle('compact', MODES[g.mode].name.length > 10)
  $('.mode').setAttribute('aria-label', 'Game modes, currently ' + MODES[g.mode].name)
  const goal = $('#goal')
  goal.textContent = g.prompt.slice(0, -g.highlight.length)
  const highlight = document.createElement('em')
  highlight.textContent = g.highlight
  goal.append(highlight)
  $('.mission').classList.toggle('long', g.prompt.length > 20)
  $('#level-label').textContent = campaign ? 'Level' : 'Board'
  $('#level .stat-value').innerHTML = icon('flag') + (g.mode === 'daily' ? g.level+'/3' : pad(g.level)) + (campaign ? icon('next') : '')
  $('#level').disabled = !campaign
  $('#level').title = campaign ? 'Choose level' : ''
  $('#points').textContent = String(g.score).padStart(6,'0')
  $('#life-label').textContent = timed ? 'Time' : 'Lives'
  const lives = $('#lives .stat-value')
  lives.classList.remove('urgent')
  lives.setAttribute('aria-label', timed ? 'Time remaining' : practice ? 'Unlimited lives' : g.lives + ' lives')
  if (timed) renderClock()
  else lives.innerHTML = practice ? icon('infinity') : [1,2,3].map(i => '<span class="'+(i>g.lives?'empty':'')+'">'+icon('heart')+'</span>').join('')
  $('#count').textContent = g.found + '/' + g.target
  $('#fill').style.width = g.found / g.target * 100 + '%'
  $('[data-action=hint]').hidden = !allowsHints(g.mode)
  foes.slice(g.enemies.length).forEach(foe => foe.remove())
  for (const [i,cell] of cells.entries()) {
    const tile = g.tiles[i]
    const hero = g.player === i
    const foe = g.enemies.indexOf(i)
    const label = tile?.label || ''
    cell.firstChild.textContent = label
    cell.className = ['tile', !tile && 'spent', tile?.missed && 'missed', hero && 'player',
      hero && g.shield && 'shield', foe > -1 && 'enemy', foe > -1 && game.warning && 'warn',
      i === reveal && 'hinted', label.length > 2 && 'len'+label.length].filter(Boolean).join(' ')
    cell.setAttribute('aria-label', [hero && 'Pip', foe >= 0 && 'Puff', label || 'Empty', tile?.missed && 'missed'].filter(Boolean).join(', '))
    if (hero && pip.parentNode !== cell) cell.append(pip)
    if (foe >= 0 && foes[foe].parentNode !== cell) cell.append(foes[foe])
  }
}

function feedback(event) {
  const g = game
  const cell = cells[g.player]
  const {type} = event
  audio.play(type === 'block' ? 'star' : type, g.combo)
  const message = type === 'hit' ? g.mode === 'sprint' ? '−5s' : g.mode === 'practice' ? 'Try again' : '−1 ♥'
    : type === 'block' ? 'Blocked!' : event.shield ? 'Shield!' : '+' + event.points
  if (type === 'move') {
    $('#live').textContent = g.tiles[g.player]?.label || 'Empty'
    return
  }
  $('#live').textContent = message + '. ' + g.found + ' of ' + g.target + ' munched.'
  const label = document.createElement('strong')
  label.className = 'points ' + type
  label.textContent = message
  cell.append(label)
  setTimeout(() => label.remove(), 900)
  if (!data.reduced) {
    if (type === 'hit') {
      $('.board').animate([0,-6,6,-5,5,0].map(x=>({transform:'translateX('+x+'px)'})),240)
    } else {
      pip.animate([{transform:'scale(1.2,.7)'},{transform:'scale(.9,1.2) translateY(-10%)'},{transform:'none'}],{delay:140,duration:220})
      for (let n=0; n<9; n++) {
        const bit = document.createElement('i')
        bit.className = 'bit'
        bit.style.background = ['#fff4af','#aafe44','#ffbc27'][n%3]
        cell.append(bit)
        const a = n * 2 * Math.PI/9
        bit.animate([{transform:'translate(0,0)'},{transform:'translate('+Math.sin(a)*50+'px,'+Math.cos(a)*50+'px)',opacity:0}],490).onfinish = () => bit.remove()
      }
    }
  }
}

function finish() {
  const g = game
  const won = g.status === 'won'
  if (g.mode === 'adventure') {
    data.high[g.level] = Math.max(data.high[g.level] || 0, g.score)
    if (won) {
      const before = totals(data)
      if (g.level === data.unlocked && worldFor(g.level + 1) !== g.world) {
        g.unlock = WORLDS[g.world + 1].name + ' unlocked!'
      }
      data.stars[g.level] = Math.max(data.stars[g.level] || 0, stars(g))
      const color = colors.find(c => before < c.cost && c.cost <= totals(data))
      if (color) g.unlock = color.name + ' Pip unlocked in Settings!'
      data.unlocked = Math.max(data.unlocked, Math.min(LEVEL_COUNT, g.level + 1))
    }
  } else if (g.mode === 'daily') {
    if (data.records.day !== g.day) data.records.daily = 0
    data.records.day = g.day
    data.records.daily = Math.max(data.records.daily || 0, g.score)
  } else {
    data.records[g.mode] = Math.max(data.records[g.mode] || 0, g.score)
  }
  save()
  if (won && g.mode === 'sprint') {
    game = advance(g)
    audio.play('star')
    render()
    return
  }
  finishTimer = setTimeout(() => {
    audio.play(won || g.mode === 'sprint' ? 'win' : 'lose')
    show('result')
  }, 360)
}

// Animate the actual DOM sprites between cells, using board coordinates so
// the hop distance adapts to portrait, landscape and desktop grids.
function hop(sprite, from) {
  const to = sprite.parentElement
  if (!from || !to || from === to) return
  const dx = from.offsetLeft - to.offsetLeft
  const dy = from.offsetTop - to.offsetTop
  const height = to.clientHeight * .34
  const duration = sprite === pip ? 155 : 230
  to.animate([{zIndex:3},{zIndex:3}],duration)
  sprite.animate([
    {transform:`translate(${dx}px,${dy}px) scale(.85)`},
    {transform:`translate(${dx*.48}px,${dy*.48-height}px) scale(1.08)`},
    {transform:"translate(0,0)"}
  ],{duration, easing:"ease-out"})
}

function update(event) {
  if (!event) return
  if (event.type === "munch" && game.player === reveal) reveal = -1
  if (game.enemies.includes(reveal)) reveal = revealMatch(game)
  const sprites = [pip, ...foes]
  const origins = sprites.map(sprite => sprite.parentElement)
  render()
  if (!data.reduced) sprites.forEach((sprite,i) => hop(sprite, origins[i]))
  if (!['foe','warning','timeout'].includes(event.type)) feedback(event)
  if (game.status !== 'playing') finish()
}

function chooseMode(id) {
  if (id === 'adventure') {
    page = worldFor(game.mode === id ? game.level : data.unlocked)
    show('levels')
  } else if (id === 'practice') show('practice')
  else start(createGame({mode:id}))
}

function command(button) {
  const {action, key, level, id} = button.dataset
  if (!menu && game.status !== 'playing') return
  audio.play(action === 'pause' ? 'pause' : action === 'hint' ? 'hint' : 'click')
  switch (action) {
    case 'close': close(); break
    case 'toggle':
    case 'sound': {
      const setting = key || 'sound'
      data[setting] = !data[setting]
      if (setting === 'music' && data.music) data.sound = true
      settings()
      save()
      if (key) show('settings','[data-key='+key+']')
      else button.blur()
      break
    }
    case 'levels': chooseMode('adventure'); break
    case 'choose': chooseMode(id); break
    case 'prev':
    case 'next': page += action === 'next'?1:-1; show('levels'); break
    case 'level': start(first(Number(level))); break
    case 'startPractice': start(createGame({mode:'practice',topic:$('#skill').value,difficulty:Number($('#difficulty').value)})); break
    case 'advance': start(advance(game)); break
    case 'retry': start(createGame({mode:game.mode,topic:game.topic,difficulty:game.difficulty,level:game.mode==='adventure'?game.level:1})); break
    case 'reveal': {
      reveal = revealMatch(game)
      close()
      render()
      break
    }
    default: show(action)
  }
}

document.addEventListener('pointerdown', () => audio.unlock())
document.addEventListener('click', e => {
  const button = e.target.closest('button')
  if (!button) return
  if (button.dataset.action) command(button)
  else if (button.dataset.index !== undefined && !menu) {
    button.blur()
    update(act(game, Number(button.dataset.index)))
  }
})
document.addEventListener('change', e => {
  if (e.target.id === 'color') {
    data.color = Number(e.target.value)
    save()
    settings()
  }
})
dialog.addEventListener('cancel', e => {
  e.preventDefault()
  if (menu !== 'result') close()
})
const directions = {arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1],arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0]}
function moveInPicker(key) {
  const choices = [...document.querySelectorAll('.picker [data-action=choose]')]
  const current = choices.indexOf(document.activeElement)
  if (current < 0) return choices[0].focus()
  const [dx, dy] = directions[key]
  const tile = choices[current]
  const columnCount = getComputedStyle(tile.parentElement).gridTemplateColumns.split(' ').length
  const next = current + (dx || dy * columnCount)
  choices[Math.max(0, Math.min(choices.length - 1, next))].focus()
}
document.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return
  audio.unlock()
  const k = e.key.toLowerCase()
  if (menu === 'modes' || (!menu && home.isConnected)) {
    if (directions[k]) {
      e.preventDefault()
      moveInPicker(k)
    }
    return
  }
  if (menu) {
    if (k === 'p' && menu === 'pause' && !e.repeat) close()
    return
  }
  if (game.status !== 'playing') return
  if (directions[k]) {
    e.preventDefault()
    if (e.target instanceof HTMLElement) e.target.blur()
    const i = step(game.player,...directions[k])
    if (i !== game.player) update(act(game, i, false))
  } else if ((k === ' ' || k === 'enter') && !e.target.closest('button')) {
    e.preventDefault()
    if (!e.repeat) update(act(game,game.player))
  } else if (!e.repeat && ['p','escape','h'].includes(k)) {
    e.preventDefault()
    if (k !== 'h' || allowsHints(game.mode)) show(k === 'h' ? 'hint' : 'pause')
  }
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !menu && game.started && game.status === 'playing') show('pause')
  audio.pause(document.hidden || !!menu)
})
function loop(now) {
  if (!menu && game.status === 'playing' && game.started) {
    const seconds = Math.ceil(game.time/1000)
    update(tick(game, Math.max(0,now-lastTick)))
    if (game.mode === 'sprint' && Math.ceil(game.time/1000) !== seconds) renderClock()
  }
  lastTick = now
  requestAnimationFrame(loop)
}
settings()
$('#scene').style.backgroundImage = 'url('+images.valley+')'
home.className = 'frame'
home.innerHTML = picker(data,true)
requestAnimationFrame(loop)

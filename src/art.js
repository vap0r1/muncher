// Tiny pixel glyphs share a 16 x 16 coordinate system.
const paths = {
  help: 'M4 1h8v1h2v6h-2v1h-2v2H7V8h2V7h2V4H5v2H2V2h2z M7 13h3v3H7z',
  gear: 'M6 0h4v2h2V1h2v1h1v2h-1v2h2v4h-2v2h1v2h-1v1h-2v-1h-2v2H6v-2H4v1H2v-1H1v-2h1v-2H0V6h2V4H1V2h1V1h2v1h2z M6 5v1H5v4h1v1h4v-1h1V6h-1V5z',
  pause: 'M3 2h4v12H3z M10 2h4v12h-4z',
  play: 'M3 1h2v1h2v1h2v2h2v1h2v1h2v2h-2v1h-2v1H9v2H7v1H5v1H3z',
  close: 'M2 1h2v2h2v2h2v1h1V5h1V3h2V1h2v1h1v2h-2v2h-2v2h-1v1h1v1h2v2h2v2h-1v1h-2v-2h-2v-2H8v-1H7v1H6v2H4v2H2v-1H1v-2h2v-2h2V8h1V7H5V6H3V4H1V2h1z',
  down: 'M1 5h14v2h-2v2h-2v2H9v2H7v-2H5V9H3V7H1z',
  next: 'M4 1h3v2h2v2h2v2h2v2h-2v2H9v2H7v2H4v-3h2v-2h2V6H6V4H4z',
  right: 'M8 1h2v2h2v2h2v2h2v2h-2v2h-2v2h-2v2H8v-3h2v-2H0V6h10V4H8z',
  pad: 'M2 3h12v2h1v3h1v6h-3v-1h-1v-2H4v2H3v1H0V8h1V5h1z M4 5v2H2v1h2v2h1V8h2V7H5V5z M10 8h2V6h-2z M12 10h2V8h-2z',
  sound: 'M0 6h3V5h1V4h1V3h1V2h2v12H6v-1H5v-1H4v-1H3v-1H0z M10 5h1v1h1v4h-1v1h-1z M12 2h1v1h1v1h1v2h1v4h-1v2h-1v1h-1v1h-1v-2h1v-2h1V6h-1V4h-1z',
  mute: 'M0 6h3V5h1V4h1V3h1V2h2v12H6v-1H5v-1H4v-1H3v-1H0z M10 5h2v2h2V5h2v2h-2v2h2v2h-2V9h-2v2h-2V9h2V7h-2z',
  mouse: 'M5 0h6v1h2v2h1v10h-1v2h-2v1H5v-1H3v-2H2V3h1V1h2z M4 8v5h2v1h4v-1h2V8z M9 2v4h3V3h-1V2z',
  infinity: 'M2 4h4v1h1v1h2V5h1V4h4v1h2v6h-2v1h-4v-1H9v-1H7v1H6v1H2v-1H0V5h2z M2 6v4h3V9h1V7H5V6z M14 6h-3v1h-1v2h1v1h3z',
  lock: 'M5 1h6v1h1v1h1v4h1v8H2V7h1V3h1V2h1z M5 7h6V4h-1V3H6v1H5z M7 9v4h2V9z',
  restart: 'M3 4V2h2V1h6v1h2v2h2v8h-2v2h-2v1H5v-1H3v-3h2v1h2v1h3v-1h2V5h-2V4H6v1H5v1h2v2H0V2h2v2z',
  check: 'M0 8h2V6h2v2h2v2h1V8h2V6h2V4h2V2h2v2h1v2h-2v2h-2v2h-2v2H8v2H5v-2H3v-2H0z',
}
const colored = {
  calendar: [['#fff2cc','M1 4h14v11H1z'],['#ff536a','M1 2h14v4H1z'],['#c1ceef','M4 0h2v4H4z M10 0h2v4h-2z'],['#262a4f','M3 8h2v2H3z M7 8h2v2H7z M11 8h2v2h-2z M3 11h2v2H3z M7 11h2v2H7z']],
  heart: [
    ['#130f31','M2 1h5v2h2V1h5v2h2v6h-2v2h-2v2h-2v2H6v-2H4v-2H2V9H0V3h2z'],
    ['#d51c53','M2 2h4v1h1v1h2V3h1V2h4v2h1v4h-2v2h-2v2H9v2H7v-2H5v-2H3V8H1V4h1z'],
    ['#ff5161','M2 2h4v1h1v1h2V3h1V2h3v1h1v4h-2v2h-2v2H6v-1H5V9H3V8H1V4h1z'],
    ['#ffdfca','M3 3h3v1H4v2H3z'],
  ],
  star: [
    ['#ef911e','M7 0h2v2h1v2h1v1h5v3h-2v2h-2v2h1v4h-3v-1H9v-1H7v1H6v1H3v-4h1v-2H2V8H0V5h5V4h1V2h1z'],
    ['#ffdb39','M7 0h2v2h1v2h1v1h5v1h-2v2h-2v2h-1v3H9v-1H7v1H5v1H4v-4H3V8H2V7H1V5h4V4h1V2h1z'],
    ['#fff8af','M7 2h1v3H7v2H2V6h4V4h1z'],
  ],
  flag: [
    ['#aebbdc','M2 1h2v14H2z M1 14h5v1H1z'],
    ['#fffde6','M2 0h2v2H2z M2 3h1v10H2z'],
    ['#36b353','M4 2h6v1h5v7H9V9H4z'],
    ['#98f95c','M4 2h6v1h5v5h-5V7H4z'],
    ['#e0ffa6','M4 2h6v1H4z'],
  ],
  sparkle: [['#ffcc35','M7 0h2v4h2v2h2v1h3v2h-3v1h-2v2H9v4H7v-4H5v-2H3V9H0V7h3V6h2V4h2z'],['#fff7ad','M7 5h2v2h2v2H9v2H7V9H5V7h2z']],
  bulb: [['#ffc536','M5 0h6v1h2v2h1v5h-2v2h-1v1H5v-1H4V8H2V3h1V1h2z'],['#fff9aa','M5 1h5v1H6v1H5v3H3V3h1V2h1z'],['#c7d8fa','M5 12h6v2h-1v1H6v-1H5z']],
  clock: [['#ffd056','M3 1h10v2h2v2h1v6h-1v2h-2v2H3v-2H1v-2H0V5h1V3h2z'],['#21264b','M7 3h2v5h3v2H7z']],
  book: [['#82bdff','M0 2h6v1h2V2h8v11H9v1H7v-1H0z'],['#fff3cf','M1 1h5v1h1v10H6v-1H1z M15 1H10v1H9v10h1v-1h5z']],
}
export function icon(name) {
  const rotate = {up:-90, downArrow:90, left:180, prev:180}[name]
  const parts = colored[name] ?? [['currentColor', paths[rotate ? (name === 'prev' ? 'next' : 'right') : name]]]
  return `<svg class="icon i-${name}" aria-hidden="true" viewBox="0 0 16 16" fill-rule="evenodd" ${rotate ? 'style="transform:rotate('+rotate+'deg)"' : ''}>${parts.map(([fill,d]) => `<path fill="${fill}" d="${d}"/>`).join('')}</svg>`
}

const letters = {
  M:'M0 0h3v1h1v2h1V1h1V0h3v10H6V5H5v2H4V5H3v5H0z',
  U:'M0 0h3v8h2V0h3v9H7v1H1V9H0z',
  N:'M0 0h3v2h1v2h1V0h3v10H5V8H4V6H3v4H0z',
  C:'M1 0h6v1h1v2H5V2H3v6h2V7h3v2H7v1H1V9H0V1h1z',
  H:'M0 0h3v4h2V0h3v10H5V6H3v4H0z',
  Q:'M1 0h6v1h1v7H7v1h2v2H6v-1H1V9H0V1h1z M3 2v6h2V2z',
  E:'M0 0h7v2H3v2h3v2H3v2h4v2H0z',
  S:'M1 0h7v2H3v2h4v1h1v4H7v1H0V8h5V6H1V5H0V1h1z',
  T:'M0 0h9v2H6v8H3V2H0z',
}
export function logo() {
  const word = [...'MUNCHQUEST'].map((c,i) => `<path transform="translate(${[2,12,21,30,39,52,62,71,79,88][i]} 3)" d="${letters[c]}" fill="url(#${i<5?'cream':'gold'})"/>`).join('')
  return `<svg viewBox="0 0 100 18" aria-hidden="true" fill-rule="evenodd">
    <defs>
    <linearGradient id="cream" x2="0" y2="1"><stop stop-color="white"/><stop offset=".65" stop-color="#fffce0"/><stop offset=".65" stop-color="#ffe5a6"/></linearGradient>
    <linearGradient id="gold" x2="0" y2="1"><stop stop-color="#fff5a2"/><stop offset=".2" stop-color="#ffe34c"/><stop offset=".65" stop-color="#ffda22"/><stop offset=".65" stop-color="#ffaf16"/></linearGradient>
    <g id="face">${word}</g></defs>
    <use href="#face" stroke="#100e26" stroke-width="3" y="1.5"/>
    <use href="#face" stroke="#151737" stroke-width="3"/>
    <use href="#face" stroke="#151737" stroke-width="1" y=".6"/>
    <use href="#face"/>
  </svg>`
}

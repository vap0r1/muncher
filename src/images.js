// Vite emits separate, cacheable PNGs for web builds. In the portable build,
// keep short blob URLs in the DOM, even when the source data is several MB.
const assets = import.meta.glob('./images/*.png', {eager:true, query:'?url', import:'default'})
export const images = {}
for (const [path, url] of Object.entries(assets)) {
  const name = path.split('/').pop().slice(0, -4)
  if (url.startsWith('data:')) {
    const bytes = Uint8Array.from(atob(url.split(',')[1]), c => c.charCodeAt(0))
    images[name] = URL.createObjectURL(new Blob([bytes], {type:'image/png'}))
  } else images[name] = url
}

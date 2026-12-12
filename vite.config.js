import {defineConfig} from 'vite'
import {viteSingleFile} from 'vite-plugin-singlefile'
import {readFileSync} from 'node:fs'

export default defineConfig(({mode}) => {
  const portable = mode === 'portable'
  return {
    base:'./',
    build: {outDir:portable?'portable':'dist',copyPublicDir:!portable},
    plugins: portable ? [
      viteSingleFile(),
      {
        name: 'font-notices',
        transformIndexHtml: html => html.replace('</body>', () =>
          '<template id="font-licenses">' + readFileSync('public/fonts.txt','utf8') + '</template></body>')
      }
    ] : [],
  }
})

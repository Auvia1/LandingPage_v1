import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/** Plain HTML pages: <!--head-->, <!--top--> and <!--foot--> are shared, and <!--contents--> lists the page's own h2s. */
const shell = {
  name: 'shell',
  transformIndexHtml: {
    order: 'pre',
    handler(html) {
      const list = []
      return html
        .replace(/<!--(head|top|foot)-->/g, (_, part) => readFileSync(new URL(`./src/site/shell/${part}.html`, import.meta.url), 'utf8').trim())
        .replace(/<h2>(.+?)<\/h2>/g, (_, name) => { const id = name.toLowerCase().replace(/[^a-z]+/g, '-'); list.push(`<li><a href="#${id}">${name}</a></li>`); return `<h2 id="${id}">${name}</h2>` })
        .replace('<!--contents-->', () => `<nav class="legal-list" aria-label="On this page"><ol>${list.join('')}</ol></nav>`)
    },
  },
}

export default defineConfig({
  plugins: [shell, react()],
  build: { rollupOptions: { input: ['index.html', 'auvia.html', 'privacy.html', 'terms.html', 'data-deletion.html', '404.html'] } },
  server: {
    port: 3000,
    open: true
  }
})

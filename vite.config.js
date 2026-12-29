import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/** Plain HTML pages: <!--head-->, <!--top--> and <!--foot--> are shared, <!--logo--> is ours, and <!--contents--> lists the page's own h2s. */
const shell = {
  name: 'shell',
  transformIndexHtml: {
    order: 'pre',
    handler(html) {
      const list = []
      return html
        .replace(/<!--(head|top|foot)-->/g, (_, part) => readFileSync(new URL(`./src/site/shell/${part}.html`, import.meta.url), 'utf8').trim())
        .replaceAll('<!--logo-->', () => readFileSync(new URL('./src/site/nexov.svg', import.meta.url), 'utf8').trim())
        .replace(/<h2>(.+?)<\/h2>/g, (_, name) => { const id = name.toLowerCase().replace(/[^a-z]+/g, '-'); list.push(`<li><a href="#${id}">${name}</a></li>`); return `<h2 id="${id}">${name}</h2>` })
        .replace('<!--contents-->', () => `<nav class="legal-list" aria-label="On this page"><ol>${list.join('')}</ol></nav>`)
    },
  },
}

/** The first screen's picture and the 3D code are asked for with the page itself, not one after the other. */
const early = {
  name: 'early',
  transformIndexHtml: {
    order: 'post',
    handler(html, { filename, bundle }) {
      const [film, name] = filename.endsWith('/index.html') ? ['work', 'nexov'] : filename.endsWith('/auvia.html') ? ['story', 'auvia'] : []
      if (!film) return
      const tags = [['up', 'portrait'], ['wide', 'landscape']].map(([kind, way]) => ({ tag: 'link', attrs: { rel: 'preload', as: 'image', href: `/story/open-${name}-${kind}.webp`, media: `(orientation: ${way})`, fetchpriority: 'high' }, injectTo: 'head' }))
      const chunks = Object.values(bundle ?? {}), wanted = new Set(), add = (c) => { if (c?.type === 'chunk' && !wanted.has(c.fileName)) { wanted.add(c.fileName); c.imports.forEach((f) => add(bundle[f])) } }
      for (const file of [`/${film}.js`, ...(film === 'story' ? ['/Auvia.jsx'] : [])]) add(chunks.find((c) => c.facadeModuleId?.endsWith(`/src/site${file}`)))
      for (const f of wanted) if (!html.includes(f)) tags.push({ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: true, href: `/${f}` }, injectTo: 'head' })
      return tags
    },
  },
}

export default defineConfig({
  plugins: [shell, early, react()],
  build: { rollupOptions: { input: ['index.html', 'auvia.html', 'privacy.html', 'terms.html', 'data-deletion.html', '404.html'] } },
  server: {
    port: 3000,
    open: true
  }
})

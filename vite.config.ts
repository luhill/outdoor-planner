import fs from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** Lists .ply / .splat files dropped in public/splats without a rebuild. */
function splatIndex(): Plugin {
  const dir = path.resolve('public/splats')
  const payload = () => {
    let files: string[] = []
    if (fs.existsSync(dir)) {
      files = fs
        .readdirSync(dir)
        .filter((name) => /\.(ply|splat)$/i.test(name) && !name.startsWith('.'))
        .sort((a, b) => a.localeCompare(b))
    }
    return JSON.stringify({ files })
  }
  const attach = (middlewares: { use: (fn: (req: { url?: string }, res: { setHeader: (k: string, v: string) => void; end: (body: string) => void }, next: () => void) => void) => void }) => {
    middlewares.use((req, res, next) => {
      const url = req.url?.split('?')[0]
      if (url !== '/splats/index.json') return next()
      res.setHeader('Content-Type', 'application/json')
      res.setHeader('Cache-Control', 'no-store')
      res.end(payload())
    })
  }
  return {
    name: 'splat-index',
    configureServer(server) {
      attach(server.middlewares)
    },
    configurePreviewServer(server) {
      attach(server.middlewares)
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'splats/index.json', source: payload() })
    },
  }
}

/** Lists tile packages under public/textures/tiles, including each metadata file. */
function tileIndex(): Plugin {
  const root = path.resolve('public/textures/tiles')
  const payload = () => {
    const packages: { id: string; metadata: string; files: { name: string; url: string }[] }[] = []
    if (fs.existsSync(root)) {
      for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
        if (!entry.isDirectory() || entry.name.startsWith('.')) continue
        const dir = path.join(root, entry.name)
        const names = fs.readdirSync(dir).filter((name) => !name.startsWith('.'))
        const metaName = names.find((name) => /metadata/i.test(name) && name.toLowerCase().endsWith('.txt'))
        const metadata = metaName ? fs.readFileSync(path.join(dir, metaName), 'utf8') : ''
        const files = names
          .filter((name) => /\.(png|jpe?g|webp)$/i.test(name))
          .sort((a, b) => a.localeCompare(b))
          .map((name) => ({
            name,
            url: `/textures/tiles/${encodeURIComponent(entry.name)}/${encodeURIComponent(name)}`,
          }))
        packages.push({ id: entry.name, metadata, files })
      }
    }
    packages.sort((a, b) => a.id.localeCompare(b.id))
    return JSON.stringify({ packages })
  }
  const attach = (middlewares: { use: (fn: (req: { url?: string }, res: { setHeader: (k: string, v: string) => void; end: (body: string) => void }, next: () => void) => void) => void }) => {
    middlewares.use((req, res, next) => {
      const url = req.url?.split('?')[0]
      if (url !== '/textures/tiles/index.json') return next()
      res.setHeader('Content-Type', 'application/json')
      res.setHeader('Cache-Control', 'no-store')
      res.end(payload())
    })
  }
  return {
    name: 'tile-index',
    configureServer(server) {
      attach(server.middlewares)
    },
    configurePreviewServer(server) {
      attach(server.middlewares)
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'textures/tiles/index.json', source: payload() })
    },
  }
}

/** Lists .glb files in public/models, including names with spaces. */
function modelIndex(): Plugin {
  const dir = path.resolve('public/models')
  const payload = () => {
    let files: string[] = []
    if (fs.existsSync(dir)) {
      files = fs
        .readdirSync(dir)
        .filter((name) => name.toLowerCase().endsWith('.glb') && !name.startsWith('.'))
        .sort((a, b) => a.localeCompare(b))
    }
    return JSON.stringify({ files })
  }
  const attach = (middlewares: { use: (fn: (req: { url?: string }, res: { setHeader: (k: string, v: string) => void; end: (body: string) => void }, next: () => void) => void) => void }) => {
    middlewares.use((req, res, next) => {
      const url = req.url?.split('?')[0]
      if (url !== '/models/index.json') return next()
      res.setHeader('Content-Type', 'application/json')
      res.setHeader('Cache-Control', 'no-store')
      res.end(payload())
    })
  }
  return {
    name: 'model-index',
    configureServer(server) {
      attach(server.middlewares)
    },
    configurePreviewServer(server) {
      attach(server.middlewares)
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'models/index.json', source: payload() })
    },
  }
}

export default defineConfig({
  plugins: [react(), splatIndex(), tileIndex(), modelIndex()],
  server: { host: '0.0.0.0', port: 5173 },
  preview: { host: '0.0.0.0', port: 4173 },
  assetsInclude: ['**/*.glb'],
})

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

export default defineConfig({
  plugins: [react(), splatIndex()],
  server: { host: '0.0.0.0', port: 5173 },
  preview: { host: '0.0.0.0', port: 4173 },
  assetsInclude: ['**/*.glb'],
})

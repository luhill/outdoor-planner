import * as THREE from 'three'

function canvasTex(size: number, draw: (ctx: CanvasRenderingContext2D, size: number) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  draw(ctx, size)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 8
  return tex
}

let pavers: THREE.CanvasTexture | null = null
let grass: THREE.CanvasTexture | null = null
let wall: THREE.CanvasTexture | null = null
let corrugation: THREE.CanvasTexture | null = null
let brick: THREE.CanvasTexture | null = null
let reeds: THREE.CanvasTexture | null = null

export function paverTexture() {
  if (pavers) return pavers
  pavers = canvasTex(1024, (ctx) => {
    ctx.fillStyle = '#6d584c'
    ctx.fillRect(0, 0, 1024, 1024)
    const pw = 118
    const ph = 59
    const gap = 4
    for (let row = 0; row < 20; row++) {
      const offset = row % 2 === 0 ? 0 : pw / 2
      for (let col = -1; col < 12; col++) {
        const x = col * (pw + gap) + offset
        const y = row * (ph + gap)
        const shade = 90 + ((row * 17 + col * 13) % 40)
        ctx.fillStyle = `rgb(${shade + 28}, ${shade - 4}, ${shade - 18})`
        ctx.fillRect(x, y, pw, ph)
        ctx.fillStyle = 'rgba(255,255,255,0.04)'
        ctx.fillRect(x, y, pw, 2)
      }
    }
  })
  pavers.repeat.set(16.7 / 2.05, 5 / 2.05)
  return pavers
}

export function grassTexture() {
  if (grass) return grass
  grass = canvasTex(512, (ctx, s) => {
    ctx.fillStyle = '#4f8a38'
    ctx.fillRect(0, 0, s, s)
    for (let i = 0; i < 1800; i++) {
      const x = Math.random() * s
      const y = Math.random() * s
      const g = 90 + Math.random() * 70
      ctx.fillStyle = `rgba(${40 + Math.random() * 30}, ${g}, ${32 + Math.random() * 20}, 0.45)`
      ctx.fillRect(x, y, 2, 6 + Math.random() * 8)
    }
  })
  grass.repeat.set(8, 8)
  return grass
}

export function wallTexture() {
  if (wall) return wall
  wall = canvasTex(512, (ctx, s) => {
    ctx.fillStyle = '#f3f4f1'
    ctx.fillRect(0, 0, s, s)
    ctx.strokeStyle = 'rgba(180, 184, 176, 0.45)'
    for (let y = 0; y < s; y += 18) {
      ctx.beginPath()
      ctx.moveTo(0, y + 0.5)
      ctx.lineTo(s, y + 0.5)
      ctx.stroke()
    }
  })
  wall.wrapS = wall.wrapT = THREE.RepeatWrapping
  wall.repeat.set(4, 1.2)
  return wall
}

export function corrugatedTexture() {
  if (corrugation) return corrugation
  corrugation = canvasTex(256, (ctx, s) => {
    for (let x = 0; x < s; x++) {
      const band = Math.sin((x / s) * Math.PI * 22)
      const v = 188 + band * 42
      ctx.fillStyle = `rgb(${v}, ${v + 2}, ${v + 3})`
      ctx.fillRect(x, 0, 1, s)
    }
  })
  corrugation.repeat.set(8, 2)
  return corrugation
}

export function brickTexture() {
  if (brick) return brick
  brick = canvasTex(256, (ctx, s) => {
    ctx.fillStyle = '#8a5a43'
    ctx.fillRect(0, 0, s, s)
    const bw = 48
    const bh = 22
    for (let row = 0; row < 14; row++) {
      const off = row % 2 ? bw / 2 : 0
      for (let col = -1; col < 8; col++) {
        ctx.fillStyle = `rgb(${120 + ((row + col) % 4) * 8}, ${70 + (col % 3) * 6}, ${52})`
        ctx.fillRect(col * bw + off + 1, row * bh + 1, bw - 3, bh - 3)
      }
    }
  })
  brick.repeat.set(2, 2)
  return brick
}

export const BUILTIN_TILES = [
  { id: 'sandstone', name: 'Sandstone', color: '#d7c4a3' },
  { id: 'concrete', name: 'Concrete', color: '#b7b7b2' },
  { id: 'terracotta', name: 'Terracotta', color: '#c4653a' },
] as const

export type BuiltinTileId = (typeof BUILTIN_TILES)[number]['id']

const tileCache = new Map<string, THREE.CanvasTexture>()

function shade(n: number) {
  const x = Math.sin(n * 12.9898) * 43758.5453
  return x - Math.floor(x)
}

function drawBuiltinTile(ctx: CanvasRenderingContext2D, size: number, id: string) {
  const base = id === 'concrete' ? [183, 183, 178] : id === 'terracotta' ? [196, 101, 58] : [215, 196, 163]
  ctx.fillStyle = `rgb(${base[0]}, ${base[1]}, ${base[2]})`
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 700; i++) {
    const x = Math.floor(shade(i * 3 + 1) * size)
    const y = Math.floor(shade(i * 3 + 2) * size)
    const j = Math.floor((shade(i * 3 + 4) - 0.5) * 28)
    ctx.fillStyle = `rgba(${base[0]! + j}, ${base[1]! + j}, ${base[2]! + j}, 0.45)`
    ctx.fillRect(x, y, 2 + Math.floor(shade(i * 5) * 4), 2 + Math.floor(shade(i * 7) * 3))
  }
  if (id === 'terracotta') {
    ctx.strokeStyle = 'rgba(120, 48, 28, 0.18)'
    ctx.lineWidth = 2
    for (let y = 18; y < size; y += 22) {
      ctx.beginPath()
      ctx.moveTo(8, y)
      ctx.lineTo(size - 8, y + 4)
      ctx.stroke()
    }
  }
  if (id === 'concrete') {
    ctx.fillStyle = 'rgba(90, 90, 88, 0.35)'
    for (let i = 0; i < 40; i++) {
      const x = shade(i + 20) * size
      const y = shade(i + 80) * size
      ctx.beginPath()
      ctx.arc(x, y, 1.2, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

/** One 60 cm tile face, without grout. Repeated by the floor grid. */
export function builtinTileTexture(id: string) {
  const key = BUILTIN_TILES.some((tile) => tile.id === id) ? id : 'sandstone'
  const cached = tileCache.get(key)
  if (cached) return cached
  const tex = canvasTex(256, (ctx, size) => drawBuiltinTile(ctx, size, key))
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping
  tex.repeat.set(1, 1)
  tileCache.set(key, tex)
  return tex
}

export function reedTexture() {
  if (reeds) return reeds
  reeds = canvasTex(256, (ctx, s) => {
    ctx.fillStyle = '#c2b48a'
    ctx.fillRect(0, 0, s, s)
    for (let x = 0; x < s; x += 3) {
      const shade = 140 + (x % 5) * 12
      ctx.strokeStyle = `rgb(${shade}, ${shade - 30}, ${shade - 70})`
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x + (x % 7) - 3, s)
      ctx.stroke()
    }
  })
  reeds.repeat.set(6, 1)
  return reeds
}

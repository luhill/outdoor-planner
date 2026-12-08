import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { FrontTexture } from '../floorShape'

const TILE_M = 0.6

function canvasTexture(paint: (ctx: CanvasRenderingContext2D, size: number) => void) {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return new THREE.CanvasTexture(canvas)
  paint(ctx, size)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 8
  tex.needsUpdate = true
  return tex
}

const grass = canvasTexture((ctx, size) => {
  ctx.fillStyle = '#3c7a3a'
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * size
    const y = Math.random() * size
    ctx.strokeStyle = Math.random() > 0.5 ? '#2d5c2a' : '#8fbf55'
    ctx.globalAlpha = 0.55
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + 1.5, y - 7)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
})

const pebbles = canvasTexture((ctx, size) => {
  ctx.fillStyle = '#c4b8a4'
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 180; i++) {
    const x = Math.random() * size
    const y = Math.random() * size
    const r = 6 + Math.random() * 14
    ctx.fillStyle = Math.random() > 0.5 ? '#8d8680' : '#e4d8c8'
    ctx.beginPath()
    ctx.ellipse(x, y, r, r * 0.72, Math.random(), 0, Math.PI * 2)
    ctx.fill()
  }
})

export function useZoneMap(texture: FrontTexture, uploadUrl: string | null, width: number, depth: number) {
  const grassMap = useMemo(() => grass.clone(), [])
  const pebbleMap = useMemo(() => pebbles.clone(), [])
  const upload = useMemo(() => {
    if (texture !== 'upload' || !uploadUrl) return null
    const tex = new THREE.TextureLoader().load(uploadUrl)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping
    return tex
  }, [texture, uploadUrl])

  const map = texture === 'pebbles' ? pebbleMap : texture === 'upload' && upload ? upload : grassMap
  useEffect(() => {
    map.repeat.set(Math.max(width, 0.3) / TILE_M, Math.max(depth, 0.05) / TILE_M)
    map.needsUpdate = true
  }, [map, width, depth])
  return map
}

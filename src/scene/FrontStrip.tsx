import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { frontZonePlacement } from '../floorShape'
import { usePlanner } from '../store'

const TILE_M = 0.6

function canvasTexture(paint: (ctx: CanvasRenderingContext2D, size: number) => void) {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return new THREE.Texture()
  paint(ctx, size)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 8
  tex.needsUpdate = true
  return tex
}

function grassTexture() {
  return canvasTexture((ctx, size) => {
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
}

function pebbleTexture() {
  return canvasTexture((ctx, size) => {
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
}

export function FrontStrip() {
  const ground = usePlanner((s) => s.ground)
  const floor = usePlanner((s) => s.floor)
  const zone = usePlanner((s) => s.frontZone)
  const showFloor = usePlanner((s) => s.showFloor)
  const placement = frontZonePlacement(ground, floor, zone)
  const grass = useMemo(() => grassTexture(), [])
  const pebbles = useMemo(() => pebbleTexture(), [])
  const upload = useMemo(() => {
    if (placement.texture !== 'upload' || !placement.uploadUrl) return null
    const tex = new THREE.TextureLoader().load(placement.uploadUrl)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping
    return tex
  }, [placement.texture, placement.uploadUrl])

  useEffect(() => {
    const tex = placement.texture === 'pebbles' ? pebbles : placement.texture === 'upload' && upload ? upload : grass
    tex.repeat.set(Math.max(placement.width, 0.3) / TILE_M, Math.max(placement.depth, 0.05) / TILE_M)
    tex.needsUpdate = true
  }, [grass, pebbles, upload, placement.texture, placement.width, placement.depth])

  if (!showFloor) return null
  const map = placement.texture === 'pebbles' ? pebbles : placement.texture === 'upload' && upload ? upload : grass
  const localX = placement.x - ground.width / 2
  return (
    <mesh
      name="FrontStrip"
      position={[localX, 0.018, placement.z]}
      rotation={[-Math.PI / 2, 0, 0]}
      userData={{
        x: placement.x,
        z: placement.z,
        width: placement.width,
        depth: placement.depth,
        texture: placement.texture,
        edited: zone.edited,
      }}
      receiveShadow
      raycast={() => null}
    >
      <planeGeometry args={[placement.width, placement.depth]} />
      <meshStandardMaterial map={map} roughness={0.92} metalness={0} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
    </mesh>
  )
}

import { Canvas } from '@react-three/fiber'
import { useEffect } from 'react'
import * as THREE from 'three'
import { formatHour, sunAngles } from './calib'
import { floorSize } from './planes'
import { Experience } from './scene/Experience'
import { actions, getState, usePlanner } from './store'
import { Sidebar } from './ui/Sidebar'
import { splatKind } from './splats'
import { fetchTilePackages } from './tilePackages'

export function App() {
  const hour = usePlanner((s) => s.hour)
  const view = usePlanner((s) => s.view)
  const activePlane = usePlanner((s) => s.activePlane)
  const ground = usePlanner((s) => s.ground)
  const roof = usePlanner((s) => s.roof)
  const floor = usePlanner((s) => s.floor)
  const sun = sunAngles(hour)
  const slab = floorSize(ground, floor)

  useEffect(() => {
    let cancelled = false
    fetch('/splats/index.json')
      .then((res) => (res.ok ? res.json() : { files: [] }))
      .then((data: { files?: unknown }) => {
        if (cancelled) return
        const files = Array.isArray(data.files) ? data.files.filter((name): name is string => typeof name === 'string' && splatKind(name) != null) : []
        actions.setSplatCatalog(files)
      })
      .catch(() => {
        if (!cancelled) actions.setSplatCatalog([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    fetchTilePackages()
      .then((packages) => {
        if (!cancelled) actions.setTilePackages(packages)
      })
      .catch(() => {
        if (!cancelled) actions.setTilePackages([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (isTyping(event.target)) return
      if (event.key === 'Backspace') event.preventDefault()
      if (event.key === 'Delete' || event.key === 'Backspace') {
        const id = getState().selectedId
        if (id) actions.remove(id)
      }
      if (event.key === 'Escape') {
        if (document.pointerLockElement) document.exitPointerLock()
        actions.select(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="app">
      <Sidebar />
      <main className="viewport">
        <Canvas
          shadows="soft"
          dpr={[1, 1.75]}
          camera={{ position: [20.5, 10.5, 16.5], fov: 42, near: 0.1, far: 200 }}
          gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
          onPointerMissed={() => actions.select(null)}
          onCreated={({ scene, raycaster, camera, gl }) => {
            raycaster.layers.set(1)
            if (import.meta.env.DEV) {
              const dev = window as Window & { __patioScene?: THREE.Scene; __patioCamera?: THREE.Camera; __patioGl?: THREE.WebGLRenderer }
              dev.__patioScene = scene
              dev.__patioCamera = camera
              dev.__patioGl = gl
            }
          }}
        >
          <Experience />
        </Canvas>
        <div className="hud">
          <strong>
            Reference {ground.width.toFixed(2)} × {ground.depth.toFixed(2)} m · floor {slab.width.toFixed(2)} × {slab.depth.toFixed(2)} m · ceiling {roof.slopeDeg.toFixed(1)}°
          </strong>
          <span>
            {formatHour(hour)} · elev {sun.elevDeg.toFixed(0)}° · {view === 'orbit' ? 'Orbit' : view === 'walk' ? 'Walk, 1.7 m above the new floor' : 'Top'}
            {' · snap '}
            {activePlane}
          </span>
        </div>
        {view === 'walk' && <div className="hint">Click to look · WASD or arrows to move · eye stays 1.7 m above the new floor</div>}
      </main>
    </div>
  )
}

function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable
}

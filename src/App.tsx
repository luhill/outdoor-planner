import { Canvas } from '@react-three/fiber'
import { useEffect } from 'react'
import * as THREE from 'three'
import { formatHour, sunAngles } from './calib'
import { Experience } from './scene/Experience'
import { actions, getState, usePlanner } from './store'
import { Sidebar } from './ui/Sidebar'

export function App() {
  const hour = usePlanner((s) => s.hour)
  const view = usePlanner((s) => s.view)
  const showOverlay = usePlanner((s) => s.showOverlay)
  const sun = sunAngles(hour)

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
          onCreated={({ raycaster }) => {
            raycaster.layers.set(1)
          }}
        >
          <Experience />
        </Canvas>
        <div className="hud">
          <strong>16.7 m × 5.0 m · 5° flyover</strong>
          <span>
            {formatHour(hour)} · elev {sun.elevDeg.toFixed(0)}° · {view === 'orbit' ? 'Orbit' : view === 'walk' ? 'Walk, eye 1.7 m' : 'Top'}
            {showOverlay ? ' · overlay on' : ' · overlay off'}
          </span>
        </div>
        {view === 'walk' && <div className="hint">Click to look · WASD or arrows to move · Esc releases the mouse</div>}
      </main>
    </div>
  )
}

function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable
}

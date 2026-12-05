import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useRef } from 'react'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import * as THREE from 'three'
import { actions, exportApi, usePlanner } from '../store'
import { Furniture } from './Furniture'
import { Ground } from './Ground'
import { House } from './House'
import { Lighting } from './Lighting'
import { Pergola } from './Pergola'
import { Site } from './Site'
import { SnapPlanes } from './SnapPlanes'
import { SplatField } from './SplatField'

const ORBIT_TARGET: [number, number, number] = [8.35, 1.2, 2.2]
const TOP_TARGET: [number, number, number] = [8.35, 0, 2.5]

function exportGroup(group: THREE.Object3D | null) {
  if (!group) {
    actions.setStatus('Scene is not ready to export')
    return
  }
  const exporter = new GLTFExporter()
  exporter.parse(
    group,
    (result) => {
      const binary = result instanceof ArrayBuffer
      const blob = new Blob([binary ? new Uint8Array(result) : JSON.stringify(result)], {
        type: binary ? 'model/gltf-binary' : 'model/gltf+json',
      })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'patio-layout.glb'
      link.click()
      URL.revokeObjectURL(url)
      actions.setStatus('Exported patio-layout.glb')
    },
    (error) => {
      console.error(error)
      actions.setStatus('Export failed')
    },
    { binary: true },
  )
}

function OrbitRig({ top }: { top: boolean }) {
  const { camera } = useThree()
  const controls = useRef<any>(null)
  const dragging = usePlanner((s) => s.dragging)

  useEffect(() => {
    if (top) {
      camera.position.set(8.35, 34, 3.2)
      controls.current?.target.set(8.35, 0, 2.5)
    } else {
      camera.position.set(20.5, 10.5, 16.5)
      controls.current?.target.set(...ORBIT_TARGET)
    }
    controls.current?.update()
  }, [camera, top])

  return (
    <OrbitControls
      ref={controls}
      enabled={!dragging}
      enableDamping
      dampingFactor={0.08}
      maxPolarAngle={top ? 0.55 : Math.PI / 2.02}
      minDistance={1.6}
      maxDistance={80}
      target={top ? TOP_TARGET : ORBIT_TARGET}
    />
  )
}

const forward = new THREE.Vector3()
const right = new THREE.Vector3()

function Walker() {
  const { camera, gl } = useThree()
  const keys = useRef<Record<string, boolean>>({})
  const yaw = useRef(-Math.PI / 2)
  const pitch = useRef(-0.06)

  useEffect(() => {
    camera.position.set(2.4, 1.7, 2.5)
    yaw.current = -Math.PI / 2
    pitch.current = -0.05
    camera.rotation.order = 'YXZ'
    camera.rotation.set(pitch.current, yaw.current, 0)

    const down = (event: KeyboardEvent) => {
      if (isTyping(event.target)) return
      keys.current[event.key.toLowerCase()] = true
      if (event.key.startsWith('Arrow')) event.preventDefault()
    }
    const up = (event: KeyboardEvent) => {
      keys.current[event.key.toLowerCase()] = false
    }
    const look = (event: MouseEvent) => {
      if (document.pointerLockElement !== gl.domElement) return
      yaw.current -= event.movementX * 0.0022
      pitch.current = THREE.MathUtils.clamp(pitch.current - event.movementY * 0.0022, -0.85, 0.7)
    }
    const lock = () => {
      gl.domElement.requestPointerLock()
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('mousemove', look)
    gl.domElement.addEventListener('click', lock)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('mousemove', look)
      gl.domElement.removeEventListener('click', lock)
      if (document.pointerLockElement === gl.domElement) document.exitPointerLock()
    }
  }, [camera, gl])

  useFrame((_, delta) => {
    const k = keys.current
    const move = (k.w || k.arrowup ? 1 : 0) - (k.s || k.arrowdown ? 1 : 0)
    const strafe = (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0)
    const step = 3.4 * Math.min(delta, 0.05)
    camera.rotation.order = 'YXZ'
    camera.rotation.y = yaw.current
    camera.rotation.x = pitch.current
    camera.rotation.z = 0
    camera.updateMatrixWorld()
    camera.getWorldDirection(forward)
    forward.y = 0
    if (forward.lengthSq() > 0) forward.normalize()
    right.setFromMatrixColumn(camera.matrixWorld, 0)
    right.y = 0
    if (right.lengthSq() > 0) right.normalize()
    camera.position.addScaledVector(forward, move * step)
    camera.position.addScaledVector(right, strafe * step)
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -2, 24)
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, 0.35, 18)
    camera.position.y = 1.7
  })

  return null
}

function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable
}

export function Experience() {
  const hour = usePlanner((s) => s.hour)
  const view = usePlanner((s) => s.view)
  const hasSplat = usePlanner((s) => s.splatUpload != null || s.splatFile != null)
  const exportRoot = useRef<THREE.Group>(null)

  useEffect(() => {
    exportApi.run = () => exportGroup(exportRoot.current)
    return () => {
      exportApi.run = null
    }
  }, [])

  return (
    <>
      <Suspense fallback={null}>
        <Lighting hour={hour} />
      </Suspense>
      <SplatField />
      <Ground />
      <SnapPlanes />
      <House />
      {hasSplat ? null : <Site />}
      <group ref={exportRoot} name="PergolaAndFurniture">
        <Pergola />
        <Furniture />
      </group>
      {view === 'walk' ? <Walker /> : <OrbitRig top={view === 'top'} />}
    </>
  )
}

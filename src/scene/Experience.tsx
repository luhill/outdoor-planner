import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useRef } from 'react'
import * as THREE from 'three'
import { floorBasis } from './pose'
import { floorSize, floorToWorld } from '../planes'
import { getState, usePlanner } from '../store'
import { Furniture } from './Furniture'
import { Ground } from './Ground'
import { Lighting } from './Lighting'
import { SnapPlanes } from './SnapPlanes'
import { SplatClip } from './SplatClip'
import { SplatField } from './SplatField'

const ORBIT_TARGET: [number, number, number] = [8.35, 1.2, 2.2]
const TOP_TARGET: [number, number, number] = [8.35, 0, 2.5]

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
    const { ground, floor } = getState()
    const slab = floorSize(ground, floor)
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, Math.min(-2, slab.x0 - 1), Math.max(24, slab.x0 + slab.width + 2))
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, 0.35, Math.max(18, slab.depth + 4))
    camera.position.y = eyeOnNewFloor(camera.position.x, camera.position.z, ground, floor)
  })

  return null
}

const floorNormal = new THREE.Vector3()
const floorOrigin = new THREE.Vector3()

/** Eye height is 1.7 m of world up above the new floor, including its height and pitch. */
function eyeOnNewFloor(x: number, z: number, ground: ReturnType<typeof getState>['ground'], floor: ReturnType<typeof getState>['floor']) {
  const origin = floorToWorld(ground.width / 2, 0, ground, floor)
  floorOrigin.set(origin[0], origin[1], origin[2])
  floorNormal.set(0, 1, 0).applyQuaternion(floorBasis(ground, floor))
  if (Math.abs(floorNormal.y) < 1e-4) return floorOrigin.y + 1.7
  const y = floorOrigin.y - (floorNormal.x * (x - floorOrigin.x) + floorNormal.z * (z - floorOrigin.z)) / floorNormal.y
  return y + 1.7
}

function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable
}

export function Experience() {
  const hour = usePlanner((s) => s.hour)
  const view = usePlanner((s) => s.view)

  return (
    <>
      <Suspense fallback={null}>
        <Lighting hour={hour} />
      </Suspense>
      <SplatField />
      <SplatClip />
      <Ground />
      <SnapPlanes />
      <Furniture />
      {view === 'walk' ? <Walker /> : <OrbitRig top={view === 'top'} />}
    </>
  )
}

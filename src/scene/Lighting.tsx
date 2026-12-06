import { useLayoutEffect, useMemo, useRef } from 'react'
import { Environment, Lightformer, Sky } from '@react-three/drei'
import * as THREE from 'three'
import { sunAngles, sunVector } from '../calib'

export function Lighting({ hour }: { hour: number }) {
  const light = useRef<THREE.DirectionalLight>(null)
  const target = useMemo(() => new THREE.Object3D(), [])
  const pos = sunVector(hour)
  const { elevDeg } = sunAngles(hour)
  const warm = elevDeg < 16
  const intensity = 0.25 + Math.max(0, Math.sin((elevDeg * Math.PI) / 180)) * 3.4

  useLayoutEffect(() => {
    target.position.set(8.35, 0, 2.5)
    if (light.current) light.current.target = target
  }, [target, hour])

  return (
    <>
      <Sky sunPosition={pos} turbidity={4.2} rayleigh={0.7} mieCoefficient={0.004} mieDirectionalG={0.8} />
      <hemisphereLight args={[warm ? '#ffd2a8' : '#d5e6ff', '#c6b496', 0.72]} />
      <directionalLight
        ref={light}
        position={pos}
        intensity={intensity}
        color={warm ? '#ffb06a' : '#fff3df'}
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-bias={-0.00025}
        shadow-normalBias={0.04}
        shadow-camera-near={1}
        shadow-camera-far={100}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
      />
      <primitive object={target} />
      <Environment frames={1} resolution={512}>
        <Lightformer intensity={2.4} position={[8, 8, 10]} scale={[18, 8, 1]} color="#ffffff" />
        <Lightformer intensity={1.1} position={[-6, 4, -4]} scale={[10, 6, 1]} color="#d7e4f5" />
        <Lightformer intensity={0.7} position={[18, 3, 6]} scale={[8, 4, 1]} color="#fff0d2" />
        <Lightformer intensity={0.45} position={[8, 2, 14]} scale={[16, 3, 1]} color="#f3efe4" />
      </Environment>
    </>
  )
}

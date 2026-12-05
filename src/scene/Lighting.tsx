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
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.00025}
        shadow-normalBias={0.04}
        shadow-camera-near={1}
        shadow-camera-far={100}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
      />
      <primitive object={target} />
      <Environment frames={1} resolution={256}>
        <Lightformer intensity={2.2} position={[8, 8, 10]} scale={[18, 8, 1]} color="#ffffff" />
        <Lightformer intensity={0.8} position={[-6, 4, -4]} scale={[8, 4, 1]} color="#d7e4f5" />
        <Lightformer intensity={0.5} position={[18, 3, 6]} scale={[6, 3, 1]} color="#fff0d2" />
      </Environment>
    </>
  )
}

import { useFrame } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import * as THREE from 'three'
import type { FurnitureType, SnapPlaneId } from '../types'

const wood = new THREE.MeshStandardMaterial({ color: '#a56b43', roughness: 0.68, metalness: 0.02 })
const woodDark = new THREE.MeshStandardMaterial({ color: '#6a4630', roughness: 0.62, metalness: 0.04 })
const aluminum = new THREE.MeshStandardMaterial({ color: '#c5c9c6', roughness: 0.28, metalness: 0.92 })
const fabric = new THREE.MeshStandardMaterial({ color: '#c6b59a', roughness: 0.92, metalness: 0 })
const fabricGreen = new THREE.MeshStandardMaterial({ color: '#3f5c4e', roughness: 0.9, metalness: 0 })
const steel = new THREE.MeshStandardMaterial({ color: '#8d9296', roughness: 0.32, metalness: 0.88 })
const cabinet = new THREE.MeshStandardMaterial({ color: '#3c4144', roughness: 0.42, metalness: 0.72 })
const charcoal = new THREE.MeshStandardMaterial({ color: '#2a2c2b', roughness: 0.45, metalness: 0.55 })
const leaf = new THREE.MeshStandardMaterial({ color: '#3d7a3a', roughness: 0.8, metalness: 0 })
const leafDark = new THREE.MeshStandardMaterial({ color: '#2a5a30', roughness: 0.8, metalness: 0 })
const soil = new THREE.MeshStandardMaterial({ color: '#3a2a1c', roughness: 0.95, metalness: 0 })
const coal = new THREE.MeshStandardMaterial({ color: '#2a140c', emissive: '#ff6a1a', emissiveIntensity: 0.6, roughness: 0.8 })
const flameMat = new THREE.MeshStandardMaterial({
  color: '#ffb15a',
  emissive: '#ff7a18',
  emissiveIntensity: 1.4,
  roughness: 0.5,
  transparent: true,
  opacity: 0.9,
})

function Box({
  args,
  position,
  rotation,
  material,
}: {
  args: [number, number, number]
  position: [number, number, number]
  rotation?: [number, number, number]
  material: THREE.Material
}) {
  return (
    <mesh position={position} rotation={rotation} material={material} castShadow receiveShadow>
      <boxGeometry args={args} />
    </mesh>
  )
}

function Chair({ position, rotation }: { position: [number, number, number]; rotation: number }) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <Box args={[0.04, 0.4, 0.04]} position={[-0.18, 0.2, -0.18]} material={aluminum} />
      <Box args={[0.04, 0.4, 0.04]} position={[0.18, 0.2, -0.18]} material={aluminum} />
      <Box args={[0.04, 0.4, 0.04]} position={[-0.18, 0.2, 0.18]} material={aluminum} />
      <Box args={[0.04, 0.4, 0.04]} position={[0.18, 0.2, 0.18]} material={aluminum} />
      <Box args={[0.46, 0.06, 0.46]} position={[0, 0.45, 0]} material={fabric} />
      <Box args={[0.46, 0.42, 0.05]} position={[0, 0.66, -0.2]} material={fabric} />
    </group>
  )
}

function Dining() {
  return (
    <group name="DiningSet">
      <Box args={[2.4, 0.045, 1.0]} position={[0, 0.76, 0]} material={wood} />
      <Box args={[2.2, 0.06, 0.06]} position={[0, 0.7, 0.42]} material={aluminum} />
      <Box args={[2.2, 0.06, 0.06]} position={[0, 0.7, -0.42]} material={aluminum} />
      <Box args={[0.06, 0.7, 0.06]} position={[-1.08, 0.35, -0.4]} material={aluminum} />
      <Box args={[0.06, 0.7, 0.06]} position={[1.08, 0.35, -0.4]} material={aluminum} />
      <Box args={[0.06, 0.7, 0.06]} position={[-1.08, 0.35, 0.4]} material={aluminum} />
      <Box args={[0.06, 0.7, 0.06]} position={[1.08, 0.35, 0.4]} material={aluminum} />
      <Chair position={[-0.55, 0, 0.82]} rotation={0} />
      <Chair position={[0.55, 0, 0.82]} rotation={0} />
      <Chair position={[-0.55, 0, -0.82]} rotation={Math.PI} />
      <Chair position={[0.55, 0, -0.82]} rotation={Math.PI} />
      <Chair position={[-1.52, 0, 0]} rotation={Math.PI / 2} />
      <Chair position={[1.52, 0, 0]} rotation={-Math.PI / 2} />
    </group>
  )
}

function Lounge() {
  return (
    <group name="Lounge">
      <Box args={[2.2, 0.08, 0.86]} position={[0, 0.28, 0]} material={aluminum} />
      <Box args={[0.08, 0.28, 0.08]} position={[-1.0, 0.14, 0.34]} material={aluminum} />
      <Box args={[0.08, 0.28, 0.08]} position={[1.0, 0.14, 0.34]} material={aluminum} />
      <Box args={[0.08, 0.28, 0.08]} position={[-1.0, 0.14, -0.34]} material={aluminum} />
      <Box args={[0.08, 0.28, 0.08]} position={[1.0, 0.14, -0.34]} material={aluminum} />
      <Box args={[2.05, 0.16, 0.78]} position={[0, 0.42, 0.02]} material={fabric} />
      <Box args={[2.05, 0.46, 0.16]} position={[0, 0.66, -0.32]} material={fabricGreen} />
      <Box args={[0.14, 0.42, 0.78]} position={[-1.02, 0.52, 0.02]} material={fabric} />
      <Box args={[0.14, 0.42, 0.78]} position={[1.02, 0.52, 0.02]} material={fabric} />
      <Box args={[1.05, 0.04, 0.55]} position={[0, 0.38, 1.05]} material={wood} />
      <Box args={[0.04, 0.34, 0.04]} position={[-0.42, 0.17, 0.84]} material={aluminum} />
      <Box args={[0.04, 0.34, 0.04]} position={[0.42, 0.17, 0.84]} material={aluminum} />
      <Box args={[0.04, 0.34, 0.04]} position={[-0.42, 0.17, 1.26]} material={aluminum} />
      <Box args={[0.04, 0.34, 0.04]} position={[0.42, 0.17, 1.26]} material={aluminum} />
    </group>
  )
}

function Kitchen() {
  return (
    <group name="OutdoorKitchen">
      <Box args={[2.6, 0.86, 0.68]} position={[0, 0.43, 0]} material={cabinet} />
      <Box args={[2.68, 0.045, 0.74]} position={[0, 0.9, 0]} material={steel} />
      <Box args={[0.01, 0.7, 0.01]} position={[-0.65, 0.42, 0.35]} material={aluminum} />
      <Box args={[0.01, 0.7, 0.01]} position={[0.05, 0.42, 0.35]} material={aluminum} />
      <Box args={[0.7, 0.16, 0.48]} position={[0.7, 1.02, 0]} material={charcoal} />
      <Box args={[0.62, 0.05, 0.4]} position={[0.7, 1.12, -0.02]} material={charcoal} />
      <Box args={[0.72, 0.4, 0.4]} position={[0.7, 1.45, -0.08]} material={steel} />
      <Box args={[0.28, 0.08, 0.22]} position={[-0.85, 0.96, 0]} material={aluminum} />
    </group>
  )
}

function Planter() {
  return (
    <group name="Planter">
      <Box args={[0.7, 0.46, 0.7]} position={[0, 0.23, 0]} material={woodDark} />
      <Box args={[0.58, 0.06, 0.58]} position={[0, 0.44, 0]} material={soil} />
      <mesh position={[0, 0.78, 0]} castShadow material={leaf}>
        <sphereGeometry args={[0.28, 16, 12]} />
      </mesh>
      <mesh position={[0.16, 0.62, 0.1]} castShadow material={leafDark}>
        <sphereGeometry args={[0.18, 14, 10]} />
      </mesh>
      <mesh position={[-0.14, 0.6, -0.08]} castShadow material={leaf}>
        <sphereGeometry args={[0.16, 14, 10]} />
      </mesh>
    </group>
  )
}

function FirePit() {
  return (
    <group name="FirePit">
      <mesh position={[0, 0.16, 0]} castShadow receiveShadow material={charcoal}>
        <cylinderGeometry args={[0.48, 0.36, 0.28, 28]} />
      </mesh>
      <mesh position={[0, 0.31, 0]} rotation={[Math.PI / 2, 0, 0]} material={steel}>
        <torusGeometry args={[0.45, 0.03, 8, 28]} />
      </mesh>
      <mesh position={[0, 0.26, 0]} material={coal}>
        <cylinderGeometry args={[0.32, 0.28, 0.06, 20]} />
      </mesh>
      <mesh position={[0.12, 0.3, 0.05]} rotation={[0, 0, Math.PI / 2]} material={woodDark}>
        <cylinderGeometry args={[0.035, 0.035, 0.42, 8]} />
      </mesh>
      <mesh position={[0, 0.48, 0]} material={flameMat}>
        <coneGeometry args={[0.1, 0.28, 8]} />
      </mesh>
      <mesh position={[0.06, 0.42, 0.04]} material={flameMat}>
        <coneGeometry args={[0.06, 0.18, 6]} />
      </mesh>
    </group>
  )
}

function Fan({ plane }: { plane: SnapPlaneId }) {
  const blades = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    if (blades.current) blades.current.rotation.y += dt * 2
  })
  const lift = plane === 'ground' ? 0.55 : 0
  return (
    <group position={[0, lift, 0]} name="Fan">
      <mesh position={[0, -0.01, 0]} castShadow material={charcoal}>
        <cylinderGeometry args={[0.09, 0.09, 0.02, 16]} />
      </mesh>
      <mesh position={[0, -0.16, 0]} castShadow material={charcoal}>
        <cylinderGeometry args={[0.025, 0.025, 0.28, 8]} />
      </mesh>
      <mesh position={[0, -0.32, 0]} castShadow material={aluminum}>
        <cylinderGeometry args={[0.12, 0.12, 0.08, 20]} />
      </mesh>
      <group ref={blades} position={[0, -0.3, 0]}>
        {[0, 1, 2].map((i) => (
          <group key={i} rotation={[0, (i * Math.PI * 2) / 3, 0]}>
            <mesh position={[0.34, 0, 0]} castShadow material={wood}>
              <boxGeometry args={[0.62, 0.018, 0.12]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  )
}

function StorageCabinet() {
  return (
    <group name="Cabinet">
      <Box args={[0.9, 0.92, 0.46]} position={[0, 0.46, 0]} material={cabinet} />
      <Box args={[0.94, 0.035, 0.5]} position={[0, 0.935, 0]} material={steel} />
      <Box args={[0.012, 0.72, 0.012]} position={[0, 0.46, 0.24]} material={aluminum} />
      <Box args={[0.08, 0.025, 0.02]} position={[0.28, 0.5, 0.24]} material={aluminum} />
      <Box args={[0.08, 0.025, 0.02]} position={[-0.28, 0.5, 0.24]} material={aluminum} />
    </group>
  )
}

const bulb = new THREE.MeshStandardMaterial({ color: '#fff4d2', emissive: '#ffb45a', emissiveIntensity: 1.3, roughness: 0.4 })
const shade = new THREE.MeshStandardMaterial({ color: '#c6b59a', roughness: 0.92, side: THREE.DoubleSide })

function Pendant() {
  return (
    <group name="Pendant">
      <mesh position={[0, -0.01, 0]} castShadow material={charcoal}>
        <cylinderGeometry args={[0.07, 0.07, 0.02, 16]} />
      </mesh>
      <mesh position={[0, -0.28, 0]} material={charcoal}>
        <cylinderGeometry args={[0.008, 0.008, 0.5, 6]} />
      </mesh>
      <mesh position={[0, -0.56, 0]} castShadow material={shade}>
        <cylinderGeometry args={[0.12, 0.07, 0.14, 16, 1, true]} />
      </mesh>
      <mesh position={[0, -0.58, 0]} material={bulb}>
        <sphereGeometry args={[0.045, 12, 10]} />
      </mesh>
      <pointLight position={[0, -0.58, 0]} intensity={10} distance={6} decay={2} color="#ffd7a8" />
    </group>
  )
}

function Sconce() {
  return (
    <group name="Sconce">
      <mesh position={[0, 0, 0.012]} castShadow material={charcoal}>
        <boxGeometry args={[0.12, 0.2, 0.024]} />
      </mesh>
      <mesh position={[0, -0.02, 0.1]} castShadow material={charcoal}>
        <boxGeometry args={[0.03, 0.03, 0.16]} />
      </mesh>
      <mesh position={[0, -0.08, 0.18]} rotation={[0.5, 0, 0]} castShadow material={fabric}>
        <cylinderGeometry args={[0.07, 0.09, 0.12, 16]} />
      </mesh>
      <mesh position={[0, -0.1, 0.2]} material={bulb}>
        <sphereGeometry args={[0.035, 10, 8]} />
      </mesh>
      <pointLight position={[0, -0.1, 0.24]} intensity={8} distance={5} decay={2} color="#ffd7a8" />
    </group>
  )
}

function Bollard() {
  return (
    <group name="Bollard">
      <mesh position={[0, 0.4, 0]} castShadow material={charcoal}>
        <cylinderGeometry args={[0.04, 0.055, 0.8, 10]} />
      </mesh>
      <mesh position={[0, 0.86, 0]} castShadow material={fabric}>
        <cylinderGeometry args={[0.09, 0.07, 0.16, 12]} />
      </mesh>
      <mesh position={[0, 0.86, 0]} material={bulb}>
        <sphereGeometry args={[0.04, 10, 8]} />
      </mesh>
      <pointLight position={[0, 0.9, 0]} intensity={8} distance={5} decay={2} color="#ffd7a8" />
    </group>
  )
}

function Light({ plane }: { plane: SnapPlaneId }) {
  if (plane === 'wall') return <Sconce />
  if (plane === 'ground') return <Bollard />
  return <Pendant />
}

function Placeholder({ label }: { label: string }) {
  return (
    <mesh position={[0, 0.4, 0]} castShadow>
      <boxGeometry args={[0.8, 0.8, 0.8]} />
      <meshStandardMaterial color="#b9b4aa" roughness={0.7} wireframe />
      <meshStandardMaterial attach="material" color="#8a8478" />
    </mesh>
  )
}

function CustomModel({ url }: { url: string }) {
  const [scene, setScene] = useState<THREE.Group | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let alive = true
    const loader = new GLTFLoader()
    loader.load(
      url,
      (gltf) => {
        if (!alive) return
        const root = gltf.scene
        root.traverse((obj) => {
          const mesh = obj as THREE.Mesh
          obj.layers.enable(1)
          if (mesh.isMesh) {
            mesh.castShadow = true
            mesh.receiveShadow = true
          }
        })
        const fit = () => new THREE.Box3().setFromObject(root)
        let box = fit()
        const size = box.getSize(new THREE.Vector3())
        const maxDim = Math.max(size.x, size.y, size.z)
        if (maxDim > 0 && (maxDim > 8 || maxDim < 0.2)) {
          root.scale.multiplyScalar(1.6 / maxDim)
          box = fit()
        }
        const center = box.getCenter(new THREE.Vector3())
        root.position.x -= center.x
        root.position.z -= center.z
        root.position.y -= box.min.y
        setScene(root)
      },
      undefined,
      () => alive && setFailed(true),
    )
    return () => {
      alive = false
    }
  }, [url])

  if (failed) return <Placeholder label="Could not read model" />
  if (!scene) return <Placeholder label="Loading model" />
  return <primitive object={scene} />
}

export function FurnitureModel({ type, modelUrl, plane = 'ground' }: { type: FurnitureType; modelUrl?: string; plane?: SnapPlaneId }) {
  if (type === 'custom') {
    if (!modelUrl) return <Placeholder label="Re-upload GLB" />
    return <CustomModel url={modelUrl} />
  }
  if (type === 'dining') return <Dining />
  if (type === 'lounge') return <Lounge />
  if (type === 'kitchen') return <Kitchen />
  if (type === 'planter') return <Planter />
  if (type === 'cabinet') return <StorageCabinet />
  if (type === 'fan') return <Fan plane={plane} />
  if (type === 'light') return <Light plane={plane} />
  return <FirePit />
}

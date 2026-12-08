import { useFrame } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import * as THREE from 'three'
import { CORNER_M, DINING, LOUNGE, SIDE } from './spec'
import { modelUnitScale, readAssetExtras } from './units'
import { actions, usePlanner } from '../store'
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
  name,
  args,
  position,
  rotation,
  material,
}: {
  name?: string
  args: [number, number, number]
  position: [number, number, number]
  rotation?: [number, number, number]
  material: THREE.Material
}) {
  return (
    <mesh name={name} position={position} rotation={rotation} material={material} castShadow receiveShadow>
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

function DiningChair({ position, rotation, edge }: { position: [number, number, number]; rotation: number; edge: 'long' | 'short' }) {
  return (
    <group name="DiningChair" position={position} rotation={[0, rotation, 0]} userData={{ edge }}>
      <Chair position={[0, 0, 0]} rotation={0} />
    </group>
  )
}

function Dining() {
  const w = DINING.width
  const d = DINING.depth
  const along = d / 2 + 0.3
  const end = w / 2 + 0.3
  return (
    <group name="DiningSet" userData={{ widthM: w, depthM: d }}>
      <Box name="DiningTop" args={[w, 0.045, d]} position={[0, 0.76, 0]} material={wood} />
      <Box args={[w - 0.16, 0.06, 0.06]} position={[0, 0.7, d / 2 - 0.08]} material={aluminum} />
      <Box args={[w - 0.16, 0.06, 0.06]} position={[0, 0.7, -d / 2 + 0.08]} material={aluminum} />
      <Box args={[0.06, 0.7, 0.06]} position={[-w / 2 + 0.08, 0.35, -d / 2 + 0.1]} material={aluminum} />
      <Box args={[0.06, 0.7, 0.06]} position={[w / 2 - 0.08, 0.35, -d / 2 + 0.1]} material={aluminum} />
      <Box args={[0.06, 0.7, 0.06]} position={[-w / 2 + 0.08, 0.35, d / 2 - 0.1]} material={aluminum} />
      <Box args={[0.06, 0.7, 0.06]} position={[w / 2 - 0.08, 0.35, d / 2 - 0.1]} material={aluminum} />
      <DiningChair position={[-0.32, 0, along]} rotation={Math.PI} edge="long" />
      <DiningChair position={[0.32, 0, along]} rotation={Math.PI} edge="long" />
      <DiningChair position={[-0.32, 0, -along]} rotation={0} edge="long" />
      <DiningChair position={[0.32, 0, -along]} rotation={0} edge="long" />
      <DiningChair position={[-end, 0, 0]} rotation={Math.PI / 2} edge="short" />
      <DiningChair position={[end, 0, 0]} rotation={-Math.PI / 2} edge="short" />
    </group>
  )
}

function Lounge() {
  const w = LOUNGE.width
  const d = LOUNGE.depth
  const seat = LOUNGE.seat
  const seatT = 0.14
  const seatY = 0.42
  const longZ = -d / 2 + seat / 2
  const retD = d - seat
  const retX = w / 2 - seat / 2
  const retZ = -d / 2 + seat + retD / 2
  return (
    <group name="Lounge" userData={{ widthM: w, depthM: d, seatDepthM: seat }}>
      <Box name="LoungeSeatLong" args={[w, seatT, seat]} position={[0, seatY, longZ]} material={fabric} />
      <Box name="LoungeSeatReturn" args={[seat, seatT, retD]} position={[retX, seatY, retZ]} material={fabric} />
      <Box name="LoungeBack" args={[w - seat, 0.42, 0.1]} position={[-seat / 2, seatY + 0.22, -d / 2 + 0.06]} material={fabricGreen} />
      <Box name="LoungeBackReturn" args={[0.1, 0.42, d]} position={[w / 2 - 0.06, seatY + 0.22, 0]} material={fabricGreen} />
      <Box args={[0.1, 0.28, seat - 0.08]} position={[-w / 2 + 0.06, seatY + 0.08, longZ]} material={fabric} />
      <Box args={[0.08, 0.28, 0.08]} position={[-w / 2 + 0.08, 0.14, -d / 2 + 0.08]} material={aluminum} />
      <Box args={[0.08, 0.28, 0.08]} position={[w / 2 - 0.08, 0.14, -d / 2 + 0.08]} material={aluminum} />
      <Box args={[0.08, 0.28, 0.08]} position={[w / 2 - 0.08, 0.14, d / 2 - 0.08]} material={aluminum} />
      <Box args={[0.08, 0.28, 0.08]} position={[-w / 2 + 0.08, 0.14, -d / 2 + seat - 0.08]} material={aluminum} />
    </group>
  )
}

function SideTable() {
  const s = SIDE.width
  const h = SIDE.height
  const t = 0.018
  const inset = 0.06
  const leg = [0.035, h - t, 0.035] as [number, number, number]
  return (
    <group name="SideTable" userData={{ widthM: s, depthM: SIDE.depth, heightM: h }}>
      <Box name="SideTop" args={[s, t, s]} position={[0, h - t / 2, 0]} material={wood} />
      <Box args={leg} position={[-s / 2 + inset, (h - t) / 2, -s / 2 + inset]} material={aluminum} />
      <Box args={leg} position={[s / 2 - inset, (h - t) / 2, -s / 2 + inset]} material={aluminum} />
      <Box args={leg} position={[-s / 2 + inset, (h - t) / 2, s / 2 - inset]} material={aluminum} />
      <Box args={leg} position={[s / 2 - inset, (h - t) / 2, s / 2 - inset]} material={aluminum} />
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

const fanBlack = new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.42, metalness: 0.55, envMapIntensity: 1.25 })
const cabinetMat = new THREE.MeshStandardMaterial({ color: '#f3f0e8', roughness: 0.55, metalness: 0.02 })
const counterMat = new THREE.MeshStandardMaterial({ color: '#2c2c2c', roughness: 0.38, metalness: 0.12 })
const toeMat = new THREE.MeshStandardMaterial({ color: '#1a1a1a', roughness: 0.7, metalness: 0.05 })
const handleMat = new THREE.MeshStandardMaterial({ color: '#1c1c1c', roughness: 0.35, metalness: 0.7 })
const glassMat = new THREE.MeshStandardMaterial({
  color: '#c5dde8',
  transparent: true,
  opacity: 0.38,
  roughness: 0.05,
  metalness: 0.05,
})
const bottleMat = new THREE.MeshStandardMaterial({ color: '#1e4d32', roughness: 0.35, metalness: 0.1 })
const sinkSteel = new THREE.MeshStandardMaterial({ color: '#c5c8c6', roughness: 0.22, metalness: 0.85 })
const ceramicMat = new THREE.MeshStandardMaterial({ color: '#2a2a28', roughness: 0.72, metalness: 0.04 })
const bandMat = new THREE.MeshStandardMaterial({ color: '#8d9194', roughness: 0.3, metalness: 0.8 })

export const FAN_ROD_M = 0.9
export const FAN_DIAMETER_M = 1.32

/** METOD base: 80 cm carcass, 8 cm legs, 2.8 cm top. Depth 60 cm, worktop 63.5 cm with the extra at the front. */
const CARCASS_H = 0.8
const LEG_H = 0.08
const TOP_T = 0.028
const DEPTH = 0.6
const TOP_D = 0.635
const TOP_SHIFT = (TOP_D - DEPTH) / 2
const COUNTER_Y = LEG_H + CARCASS_H + TOP_T

export function FinishSync() {
  const cabinetColor = usePlanner((s) => s.cabinetColor)
  const counterColor = usePlanner((s) => s.counterColor)
  useLayoutEffect(() => {
    cabinetMat.color.set(cabinetColor)
    counterMat.color.set(counterColor)
  }, [cabinetColor, counterColor])
  return null
}

function Fan() {
  const blades = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    if (blades.current) blades.current.rotation.y += dt * 1.6
  })
  const radius = FAN_DIAMETER_M / 2
  const hub = 0.11
  const bladeLen = radius - hub
  return (
    <group name="Fan" userData={{ rodM: FAN_ROD_M, diameterM: FAN_DIAMETER_M }}>
      <mesh name="FanCanopy" position={[0, -0.012, 0]} castShadow receiveShadow material={fanBlack}>
        <cylinderGeometry args={[0.09, 0.09, 0.024, 20]} />
      </mesh>
      <mesh name="FanRod" position={[0, -FAN_ROD_M / 2, 0]} castShadow receiveShadow material={fanBlack}>
        <cylinderGeometry args={[0.016, 0.016, FAN_ROD_M, 12]} />
      </mesh>
      <mesh name="FanMotor" position={[0, -FAN_ROD_M - 0.04, 0]} castShadow receiveShadow material={fanBlack}>
        <cylinderGeometry args={[0.12, 0.12, 0.08, 24]} />
      </mesh>
      <group ref={blades} name="FanBlades" position={[0, -FAN_ROD_M, 0]}>
        {[0, 1, 2].map((i) => (
          <group key={i} rotation={[0, (i * Math.PI * 2) / 3, 0]}>
            <mesh position={[hub + bladeLen / 2, 0, 0]} castShadow receiveShadow material={fanBlack}>
              <boxGeometry args={[bladeLen, 0.012, 0.14]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  )
}

/** Sides, back, and a floor, with the front left open for a fridge or another model. */
function OpenFront({ width, depth }: { width: number; depth: number }) {
  const t = 0.018
  const y = LEG_H + CARCASS_H / 2
  return (
    <group name="OpenFront">
      <Box name="CabinetSide" args={[t, CARCASS_H, depth]} position={[-(width / 2 - t / 2), y, 0]} material={cabinetMat} />
      <Box name="CabinetSide" args={[t, CARCASS_H, depth]} position={[width / 2 - t / 2, y, 0]} material={cabinetMat} />
      <Box name="CabinetBack" args={[width - t * 2, CARCASS_H, t]} position={[0, y, -(depth / 2 - t / 2)]} material={cabinetMat} />
      <Box name="CabinetBottom" args={[width - t * 2, t, depth - t]} position={[0, LEG_H + t / 2, 0]} material={cabinetMat} />
    </group>
  )
}

function Doors({ width }: { width: number }) {
  const z = DEPTH / 2 + 0.008
  const h = 0.7
  const y = LEG_H + 0.05 + h / 2
  if (width <= 0.62) {
    return (
      <group name="CabinetDoors">
        <Box args={[width - 0.02, h, 0.016]} position={[0, y, z]} material={cabinetMat} />
        <Box args={[0.1, 0.012, 0.014]} position={[width * 0.28, y, z + 0.012]} material={handleMat} />
      </group>
    )
  }
  const dw = (width - 0.028) / 2
  return (
    <group name="CabinetDoors">
      <Box args={[dw, h, 0.016]} position={[-dw / 2 - 0.004, y, z]} material={cabinetMat} />
      <Box args={[dw, h, 0.016]} position={[dw / 2 + 0.004, y, z]} material={cabinetMat} />
      <Box args={[0.012, 0.1, 0.014]} position={[-0.05, y, z + 0.012]} material={handleMat} />
      <Box args={[0.012, 0.1, 0.014]} position={[0.05, y, z + 0.012]} material={handleMat} />
    </group>
  )
}

function WineDoor({ width }: { width: number }) {
  const doorW = width - 0.02
  const doorH = 0.72
  const z = DEPTH / 2 + 0.01
  const y = LEG_H + 0.05 + doorH / 2
  const t = 0.018
  return (
    <group name="WineDoor" position={[0, y, z]}>
      <Box args={[doorW, t * 2, t]} position={[0, doorH / 2 - t, 0]} material={cabinetMat} />
      <Box args={[doorW, t * 2, t]} position={[0, -doorH / 2 + t, 0]} material={cabinetMat} />
      <Box args={[t * 2, doorH, t]} position={[-doorW / 2 + t, 0, 0]} material={cabinetMat} />
      <Box args={[t * 2, doorH, t]} position={[doorW / 2 - t, 0, 0]} material={cabinetMat} />
      <mesh name="WineGlass" position={[0, 0, -0.002]} material={glassMat}>
        <boxGeometry args={[doorW - 0.08, doorH - 0.1, 0.006]} />
      </mesh>
      {[-0.14, 0, 0.14].map((x) => (
        <mesh key={x} name="WineBottle" position={[x, -0.08, -0.08]} material={bottleMat} castShadow>
          <cylinderGeometry args={[0.032, 0.032, 0.26, 10]} />
        </mesh>
      ))}
      <Box args={[0.09, 0.012, 0.016]} position={[doorW * 0.32, 0, 0.012]} material={handleMat} />
    </group>
  )
}

function GasBbq({ width }: { width: number }) {
  const grillW = Math.min(0.62, width - 0.12)
  return (
    <group name="GasBbq" position={[0, COUNTER_Y, 0]}>
      <mesh name="GasBody" position={[0, 0.08, -0.01]} castShadow material={fanBlack}>
        <boxGeometry args={[grillW, 0.14, 0.46]} />
      </mesh>
      <mesh name="GasLid" position={[0, 0.18, -0.04]} castShadow material={fanBlack}>
        <boxGeometry args={[grillW - 0.02, 0.1, 0.38]} />
      </mesh>
      <mesh name="GasGrate" position={[0, 0.15, 0.02]} material={bandMat}>
        <boxGeometry args={[grillW - 0.08, 0.008, 0.32]} />
      </mesh>
      {[-0.16, -0.05, 0.06, 0.17].map((x) => (
        <mesh key={x} name="GasKnob" position={[x, 0.04, 0.25]} rotation={[Math.PI / 2, 0, 0]} material={fanBlack}>
          <cylinderGeometry args={[0.016, 0.016, 0.02, 10]} />
        </mesh>
      ))}
    </group>
  )
}

function Kamado() {
  return (
    <group name="Kamado" position={[0, COUNTER_Y, 0]}>
      <mesh name="KamadoEgg" position={[0, 0.3, 0]} scale={[1, 1.2, 1]} castShadow material={ceramicMat}>
        <sphereGeometry args={[0.22, 28, 20]} />
      </mesh>
      <mesh name="KamadoBand" position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]} material={bandMat}>
        <torusGeometry args={[0.21, 0.012, 8, 28]} />
      </mesh>
      <mesh name="KamadoVent" position={[0, 0.58, 0]} castShadow material={fanBlack}>
        <cylinderGeometry args={[0.028, 0.04, 0.07, 12]} />
      </mesh>
    </group>
  )
}

function SinkUnit({ width }: { width: number }) {
  const basinW = Math.min(0.52, width - 0.16)
  return (
    <group name="Sink" position={[0, COUNTER_Y, 0.02]}>
      <mesh name="SinkBasin" position={[0, -0.07, 0]} material={sinkSteel} castShadow receiveShadow>
        <boxGeometry args={[basinW, 0.14, 0.34]} />
      </mesh>
      <group name="Faucet" position={[-0.06, 0.02, -0.16]}>
        <mesh position={[0, 0.1, 0]} material={sinkSteel} castShadow>
          <cylinderGeometry args={[0.012, 0.014, 0.2, 10]} />
        </mesh>
        <mesh position={[0, 0.2, 0.07]} rotation={[Math.PI / 2, 0, 0]} material={sinkSteel}>
          <cylinderGeometry args={[0.01, 0.01, 0.14, 8]} />
        </mesh>
      </group>
      <group name="Faucet" position={[0.12, 0.02, -0.16]}>
        <mesh position={[0, 0.07, 0]} material={sinkSteel} castShadow>
          <cylinderGeometry args={[0.01, 0.012, 0.14, 10]} />
        </mesh>
        <mesh position={[0, 0.14, 0.04]} rotation={[Math.PI / 2, 0, 0]} material={sinkSteel}>
          <cylinderGeometry args={[0.008, 0.008, 0.08, 8]} />
        </mesh>
      </group>
    </group>
  )
}

function MetodCabinet({
  name,
  width,
  variant,
}: {
  name: string
  width: number
  variant: 'plain' | 'open' | 'wine' | 'gas' | 'kamado' | 'sink' | 'corner'
}) {
  const corner = variant === 'corner'
  const open = variant === 'open'
  const depth = corner ? width : DEPTH
  const topD = corner ? width : TOP_D
  const topShift = corner ? 0 : TOP_SHIFT
  return (
    <group name={name} userData={{ widthM: width, depthM: depth, corner, openFront: open }}>
      <Box name="Plinth" args={[width - 0.04, LEG_H, depth - 0.06]} position={[0, LEG_H / 2, 0.01]} material={toeMat} />
      {open ? <OpenFront width={width} depth={depth} /> : <Box name="Carcass" args={[width, CARCASS_H, depth]} position={[0, LEG_H + CARCASS_H / 2, 0]} material={cabinetMat} />}
      <Box name="Countertop" args={[width, TOP_T, topD]} position={[0, LEG_H + CARCASS_H + TOP_T / 2, topShift]} material={counterMat} />
      {corner || open ? null : variant === 'wine' ? <WineDoor width={width} /> : <Doors width={width} />}
      {variant === 'gas' && <GasBbq width={width} />}
      {variant === 'kamado' && <Kamado />}
      {variant === 'sink' && <SinkUnit width={width} />}
    </group>
  )
}

const bulb = new THREE.MeshStandardMaterial({ color: '#fff4d2', emissive: '#ffb45a', emissiveIntensity: 1.3, roughness: 0.4 })
const flangeWhite = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4, metalness: 0.02, side: THREE.DoubleSide })
const downLamp = new THREE.MeshBasicMaterial({ color: '#ffb050', side: THREE.DoubleSide, toneMapped: false })

/** Recessed ceiling light. Flange 110 mm, luminous opening 90 mm, top flush with the ceiling. */
const DOWNLIGHT_FLANGE_M = 0.11
const DOWNLIGHT_LIGHT_M = 0.09

function Downlight() {
  const flangeR = DOWNLIGHT_FLANGE_M / 2
  const lightR = DOWNLIGHT_LIGHT_M / 2
  return (
    <group name="Downlight" userData={{ flangeDiameterM: DOWNLIGHT_FLANGE_M, lightDiameterM: DOWNLIGHT_LIGHT_M }}>
      <mesh name="DownlightFlange" position={[0, -0.004, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow material={flangeWhite}>
        <ringGeometry args={[lightR, flangeR, 48]} />
      </mesh>
      <mesh name="DownlightLamp" position={[0, -0.008, 0]} rotation={[Math.PI / 2, 0, 0]} material={downLamp}>
        <circleGeometry args={[lightR, 40]} />
      </mesh>
      <pointLight position={[0, -0.12, 0]} intensity={8} distance={5} decay={2} color="#fff1d6" />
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
  return <Downlight />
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

function CustomModel({ url, plane, onBounds }: { url: string; plane: SnapPlaneId; onBounds?: (width: number, depth: number) => void }) {
  const [scene, setScene] = useState<THREE.Group | null>(null)
  const [failed, setFailed] = useState(false)
  const boundsRef = useRef(onBounds)
  boundsRef.current = onBounds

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
        const finding = modelUnitScale(root, readAssetExtras(gltf.parser?.json))
        if (finding.factor !== 1) root.scale.multiplyScalar(finding.factor)
        root.updateWorldMatrix(true, true)
        const box = new THREE.Box3().setFromObject(root)
        const center = box.getCenter(new THREE.Vector3())
        const placed = box.getSize(new THREE.Vector3())
        root.position.x -= center.x
        root.position.z -= center.z
        root.position.y -= box.min.y
        const span = Math.max(placed.x, placed.z, 1e-4)
        const flat = plane === 'ground' && (placed.y < 0.03 || (placed.y < 0.08 && placed.y < span * 0.05))
        if (flat) {
          const lift = 0.025
          root.position.y += lift
          root.userData.floorLift = lift
          root.traverse((child) => {
            const mesh = child as THREE.Mesh
            if (!mesh.isMesh) return
            mesh.renderOrder = 3
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
            for (const mat of mats) {
              if (!mat) continue
              mat.side = THREE.DoubleSide
              mat.polygonOffset = true
              mat.polygonOffsetFactor = -4
              mat.polygonOffsetUnits = -4
            }
          })
        }
        root.name = 'CustomModel'
        root.userData.unitFinding = finding
        root.userData.placedMax = Math.max(placed.x, placed.y, placed.z)
        root.userData.placedSize = { width: placed.x, depth: placed.z, height: placed.y }
        boundsRef.current?.(placed.x, placed.z)
        actions.setStatus(finding.note)
        setScene(root)
      },
      undefined,
      () => alive && setFailed(true),
    )
    return () => {
      alive = false
    }
  }, [url, plane])

  if (failed) return <Placeholder label="Could not read model" />
  if (!scene) return <Placeholder label="Loading model" />
  return <primitive object={scene} />
}

export function FurnitureModel({
  type,
  modelUrl,
  plane = 'ground',
  modelScale = 1,
  onBounds,
}: {
  type: FurnitureType
  modelUrl?: string
  plane?: SnapPlaneId
  modelScale?: number
  onBounds?: (width: number, depth: number) => void
}) {
  if (type === 'custom') {
    if (!modelUrl) return <Placeholder label="Re-upload GLB" />
    return (
      <group name="ModelScale" scale={modelScale}>
        <CustomModel url={modelUrl} plane={plane} onBounds={onBounds} />
      </group>
    )
  }
  if (type === 'dining') return <Dining />
  if (type === 'lounge') return <Lounge />
  if (type === 'side') return <SideTable />
  if (type === 'kitchen') return <Kitchen />
  if (type === 'planter') return <Planter />
  if (type === 'cabinet' || type === 'cabinet60') return <MetodCabinet name="Cabinet60" width={0.6} variant="plain" />
  if (type === 'cabinet60open') return <MetodCabinet name="Cabinet60Open" width={0.6} variant="open" />
  if (type === 'cabinet80') return <MetodCabinet name="Cabinet80" width={0.8} variant="plain" />
  if (type === 'cabinet80open') return <MetodCabinet name="Cabinet80Open" width={0.8} variant="open" />
  if (type === 'corner') return <MetodCabinet name="CornerCabinet" width={CORNER_M} variant="corner" />
  if (type === 'wine') return <MetodCabinet name="WineFridge" width={0.6} variant="wine" />
  if (type === 'gas') return <MetodCabinet name="GasBbqCabinet" width={0.8} variant="gas" />
  if (type === 'kamado') return <MetodCabinet name="KamadoCabinet" width={0.8} variant="kamado" />
  if (type === 'sink') return <MetodCabinet name="SinkCabinet" width={0.8} variant="sink" />
  if (type === 'fan') return <Fan />
  if (type === 'light') return <Light plane={plane} />
  return <FirePit />
}

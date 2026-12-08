import * as THREE from 'three'
import { isCabinet } from '../furniture/spec'
import type { FloorSettings, GroundSettings, RoofSettings } from '../planes'
import type { FurnitureType, SnapPlaneId } from '../types'

const DEG = Math.PI / 180
const UP = new THREE.Vector3(0, 1, 0)

/** Reference ground orientation. Local +Y is the reference normal. */
export function referenceBasis(ground: GroundSettings) {
  return new THREE.Quaternion().setFromEuler(new THREE.Euler(ground.pitchDeg * DEG, 0, ground.rollDeg * DEG, 'XYZ'))
}

/** New floor: reference tilt, then the floor's own pitch about the back edge. */
export function floorBasis(ground: GroundSettings, floor: FloorSettings) {
  const pitch = new THREE.Quaternion().setFromEuler(new THREE.Euler(floor.pitchDeg * DEG, 0, 0, 'XYZ'))
  return referenceBasis(ground).multiply(pitch)
}

/** Orientation of the snap plane. Local +Y is the plane normal. Ground means the new floor. */
export function planeBasis(plane: SnapPlaneId, ground: GroundSettings, roof: RoofSettings, floor: FloorSettings) {
  const q = new THREE.Quaternion()
  if (plane === 'ground') return floorBasis(ground, floor)
  if (plane === 'roof') q.setFromEuler(new THREE.Euler(-roof.slopeDeg * DEG, 0, 0, 'XYZ'))
  return q
}

export function hangsPlumb(type: FurnitureType | undefined, plane: SnapPlaneId) {
  return type === 'fan' && plane === 'roof'
}

/** Cabinets stay upright. A floor model marked stay-level does too. The floor pitch lifts them; it does not tilt them. */
export function sitsLevel(type: FurnitureType | undefined, plane: SnapPlaneId, stayLevel?: boolean) {
  return plane === 'ground' && (Boolean(stayLevel) || isCabinet(type))
}

export function itemQuaternion(
  plane: SnapPlaneId,
  rotationY: number,
  ground: GroundSettings,
  roof: RoofSettings,
  floor: FloorSettings,
  type?: FurnitureType,
  stayLevel?: boolean,
) {
  const yaw = new THREE.Quaternion().setFromAxisAngle(UP, rotationY)
  if (hangsPlumb(type, plane) || sitsLevel(type, plane, stayLevel)) return yaw
  return planeBasis(plane, ground, roof, floor).multiply(yaw)
}

export function yawFromQuaternion(
  q: THREE.Quaternion,
  plane: SnapPlaneId,
  ground: GroundSettings,
  roof: RoofSettings,
  floor: FloorSettings,
  type?: FurnitureType,
  stayLevel?: boolean,
) {
  if (hangsPlumb(type, plane) || sitsLevel(type, plane, stayLevel)) return new THREE.Euler().setFromQuaternion(q, 'YXZ').y
  const local = planeBasis(plane, ground, roof, floor).clone().invert().multiply(q)
  return new THREE.Euler().setFromQuaternion(local, 'YXZ').y
}

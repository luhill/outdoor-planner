import * as THREE from 'three'
import type { GroundSettings, RoofSettings } from '../planes'
import type { SnapPlaneId } from '../types'

const DEG = Math.PI / 180
const UP = new THREE.Vector3(0, 1, 0)

/** Orientation of the snap plane. Local +Y is the plane normal. */
export function planeBasis(plane: SnapPlaneId, ground: GroundSettings, roof: RoofSettings) {
  const q = new THREE.Quaternion()
  if (plane === 'ground') {
    q.setFromEuler(new THREE.Euler(ground.pitchDeg * DEG, 0, ground.rollDeg * DEG, 'XYZ'))
  } else if (plane === 'roof') {
    q.setFromEuler(new THREE.Euler(-roof.slopeDeg * DEG, 0, 0, 'XYZ'))
  }
  return q
}

export function itemQuaternion(plane: SnapPlaneId, rotationY: number, ground: GroundSettings, roof: RoofSettings) {
  const yaw = new THREE.Quaternion().setFromAxisAngle(UP, rotationY)
  return planeBasis(plane, ground, roof).multiply(yaw)
}

export function yawFromQuaternion(q: THREE.Quaternion, plane: SnapPlaneId, ground: GroundSettings, roof: RoofSettings) {
  const local = planeBasis(plane, ground, roof).invert().multiply(q)
  return new THREE.Euler().setFromQuaternion(local, 'YXZ').y
}

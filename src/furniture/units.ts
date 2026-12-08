import * as THREE from 'three'

export type ModelUnit = 'm' | 'cm' | 'mm'

export type UnitFinding = {
  /** Multiply the loaded root by this so 1 metre in the file is 1 unit. */
  factor: number
  unit: ModelUnit
  /** Longest side of the loaded scene before this factor, in three.js units. */
  loadedMax: number
  note: string
}

type AssetExtras = Record<string, unknown>

/**
 * glTF 2.0 has no unit field. The specification says metres, but furniture
 * files often leave millimetre or centimetre numbers in the vertex buffer.
 * Some of those also add a 0.001 or 0.01 node scale, and some add that scale
 * on top of vertices that are already metres, which is what made uploads tiny.
 */
export function modelUnitScale(root: THREE.Object3D, extras?: AssetExtras | null): UnitFinding {
  root.updateWorldMatrix(true, true)
  const worldSize = new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3())
  const loadedMax = Math.max(worldSize.x, worldSize.y, worldSize.z)
  const loadedHeight = worldSize.y
  let rawMax = 0
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (!mesh.isMesh || !mesh.geometry) return
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
    const box = mesh.geometry.boundingBox
    if (!box) return
    const size = box.getSize(new THREE.Vector3())
    rawMax = Math.max(rawMax, size.x, size.y, size.z)
  })
  // glTF puts a unit conversion on a child node, not always on the scene root.
  let nodeScale = 1
  root.traverse((obj) => {
    const s = (Math.abs(obj.scale.x) + Math.abs(obj.scale.y) + Math.abs(obj.scale.z)) / 3
    if (s > 1e-8 && Math.abs(Math.log(s)) > Math.abs(Math.log(nodeScale))) nodeScale = s
  })

  const declared = metersPerFileUnit(extras)
  if (declared != null) {
    return fromDeclared(declared, nodeScale, loadedMax)
  }
  return fromExtents(loadedMax, loadedHeight, rawMax, nodeScale)
}

function fromDeclared(metersPerUnit: number, nodeScale: number, loadedMax: number): UnitFinding {
  const unit = unitName(metersPerUnit)
  const already = Math.abs(nodeScale - metersPerUnit) / metersPerUnit < 0.25
  if (already) {
    return {
      factor: 1,
      unit,
      loadedMax,
      note: `${label(unit)} vertices already converted by the file's node scale`,
    }
  }
  const bare = Math.abs(nodeScale - 1) < 0.05
  const factor = bare ? metersPerUnit : metersPerUnit / nodeScale
  return {
    factor,
    unit,
    loadedMax,
    note: `metadata says ${label(unit)}; scaled ×${trim(factor)} so 1 m is 1 unit`,
  }
}

function fromExtents(loadedMax: number, loadedHeight: number, rawMax: number, nodeScale: number): UnitFinding {
  // Metre vertices with an extra 0.001 or 0.01 scale. The old fit turned these into a 1.6 m box.
  if (rawMax >= 0.05 && rawMax <= 40 && nodeScale < 0.02 && loadedMax > 0 && loadedMax < 0.2) {
    const factor = 1 / nodeScale
    return {
      factor,
      unit: 'm',
      loadedMax,
      note: `metre vertices carried a ×${trim(nodeScale)} node scale and loaded at ${trim(loadedMax)} m; that scale is removed`,
    }
  }

  // A node scale already brought millimetre or centimetre vertices into metres.
  if (loadedMax >= 0.05 && loadedMax <= 40 && loadedHeight <= 12) {
    if (nodeScale < 0.002 && rawMax >= 50) {
      return {
        factor: 1,
        unit: 'mm',
        loadedMax,
        note: 'millimetre vertices already converted by a 0.001 node scale',
      }
    }
    if (nodeScale < 0.02 && nodeScale > 0.002 && rawMax >= 20) {
      return {
        factor: 1,
        unit: 'cm',
        loadedMax,
        note: 'centimetre vertices already converted by a 0.01 node scale',
      }
    }
    return { factor: 1, unit: 'm', loadedMax, note: 'extents are already metres' }
  }

  // No conversion scale. Furniture height separates the units:
  // about 0.3–2 m, or 30–200 cm, or 300–2000 mm.
  if (loadedHeight >= 200 || loadedMax >= 800) {
    return {
      factor: 0.001,
      unit: 'mm',
      loadedMax,
      note: `longest side ${trim(loadedMax)} file units read as millimetres; scaled ×0.001`,
    }
  }
  if (loadedHeight >= 8 || loadedMax >= 40) {
    return {
      factor: 0.01,
      unit: 'cm',
      loadedMax,
      note: `longest side ${trim(loadedMax)} file units read as centimetres; scaled ×0.01`,
    }
  }
  return { factor: 1, unit: 'm', loadedMax, note: 'extents are already metres' }
}

export function readAssetExtras(json: unknown): AssetExtras | null {
  if (!json || typeof json !== 'object') return null
  const asset = (json as { asset?: { extras?: unknown } }).asset
  const extras = asset?.extras
  if (!extras || typeof extras !== 'object') return null
  return extras as AssetExtras
}

function metersPerFileUnit(extras?: AssetExtras | null): number | null {
  if (!extras) return null
  const numeric = extras.metersPerUnit ?? extras.unitScale ?? extras.scale
  if (typeof numeric === 'number' && numeric > 0 && numeric <= 1) return numeric
  const raw = extras.unit ?? extras.units ?? extras.lengthUnit ?? extras.unitName
  if (typeof raw !== 'string') return null
  const text = raw.trim().toLowerCase()
  if (text === 'mm' || text.startsWith('millimet')) return 0.001
  if (text === 'cm' || text.startsWith('centimet')) return 0.01
  if (text === 'm' || text.startsWith('meter') || text.startsWith('metre')) return 1
  if (text === 'in' || text.startsWith('inch')) return 0.0254
  return null
}

function unitName(metersPerUnit: number): ModelUnit {
  if (metersPerUnit <= 0.002) return 'mm'
  if (metersPerUnit <= 0.02) return 'cm'
  return 'm'
}

function label(unit: ModelUnit) {
  if (unit === 'mm') return 'millimetre'
  if (unit === 'cm') return 'centimetre'
  return 'metre'
}

function trim(n: number) {
  if (!Number.isFinite(n)) return '0'
  const abs = Math.abs(n)
  if (abs !== 0 && abs < 0.001) return n.toExponential(2)
  if (abs >= 100) return String(Math.round(n))
  return String(Math.round(n * 1000) / 1000)
}

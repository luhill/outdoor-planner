import { useThree } from '@react-three/fiber'
import { SparkRenderer, SplatMesh } from '@sparkjsdev/spark'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { actions, usePlanner, type SplatAlign } from '../store'
import { toSparkType } from '../splats'

const DEG = Math.PI / 180
const X_AXIS = new THREE.Vector3(1, 0, 0)
const Y_AXIS = new THREE.Vector3(0, 1, 0)
const Z_AXIS = new THREE.Vector3(0, 0, 1)

function applyAlign(mesh: SplatMesh, align: SplatAlign) {
  mesh.position.set(align.x, align.y, align.z)
  const pitch = new THREE.Quaternion().setFromAxisAngle(X_AXIS, align.rotXDeg * DEG + (align.flipUpright ? Math.PI : 0))
  const yaw = new THREE.Quaternion().setFromAxisAngle(Y_AXIS, align.rotYDeg * DEG)
  const roll = new THREE.Quaternion().setFromAxisAngle(Z_AXIS, align.rotZDeg * DEG)
  // Pitch (and the upright flip) applies first, then yaw, then roll.
  // Yaw-only with the flip still matches the previous yaw × flipX(180°) pose.
  mesh.quaternion.copy(roll).multiply(yaw).multiply(pitch)
  mesh.scale.setScalar(align.scale)
  mesh.name = 'SplatField'
}

/** Gaussian splat of the yard, aligned with position, rotation, and scale. */
export function SplatField() {
  const { gl, scene, invalidate } = useThree()
  const align = usePlanner((s) => s.splatAlign)
  const upload = usePlanner((s) => s.splatUpload)
  const splatFile = usePlanner((s) => s.splatFile)
  const showSplat = usePlanner((s) => s.showSplat)
  const meshRef = useRef<SplatMesh | null>(null)
  const sparkRef = useRef<SparkRenderer | null>(null)
  const alignRef = useRef(align)
  const showRef = useRef(showSplat)
  alignRef.current = align
  showRef.current = showSplat

  useEffect(() => {
    const source = upload
      ? { name: upload.name, kind: upload.kind, fileBytes: upload.bytes as Uint8Array | undefined, url: undefined as string | undefined }
      : splatFile
        ? {
            name: splatFile,
            kind: splatFile.toLowerCase().endsWith('.splat') ? ('splat' as const) : ('ply' as const),
            fileBytes: undefined,
            url: `/splats/${encodeURIComponent(splatFile)}`,
          }
        : null
    if (!source) return

    let disposed = false
    const spark = new SparkRenderer({ renderer: gl, onDirty: () => invalidate() })
    const mesh = new SplatMesh({
      url: source.url,
      fileBytes: source.fileBytes,
      fileName: source.name,
      fileType: toSparkType(source.kind),
      raycastable: false,
      editable: true,
      onLoad: (loaded) => {
        if (disposed) return
        applyAlign(loaded, alignRef.current)
        loaded.visible = showRef.current
        const count = loaded.packedSplats?.numSplats ?? loaded.splats?.getNumSplats()
        actions.setSplatLabel(count != null ? `Loaded ${source.name} (${count.toLocaleString()} splats)` : `Loaded ${source.name}`)
        invalidate()
      },
    })
    mesh.frustumCulled = false
    applyAlign(mesh, alignRef.current)
    mesh.visible = showRef.current
    spark.name = 'SplatSpark'
    spark.visible = showRef.current
    meshRef.current = mesh
    sparkRef.current = spark
    scene.add(spark)
    scene.add(mesh)
    mesh.initialized.catch((error: unknown) => {
      if (disposed) return
      console.error(error)
      actions.setSplatLabel(error instanceof Error ? error.message : `Could not read ${source.name}`)
    })

    return () => {
      disposed = true
      meshRef.current = null
      sparkRef.current = null
      scene.remove(mesh)
      scene.remove(spark)
      mesh.dispose()
      spark.dispose()
      invalidate()
    }
  }, [upload, splatFile, gl, scene, invalidate])

  useEffect(() => {
    const mesh = meshRef.current
    if (mesh) {
      applyAlign(mesh, align)
      mesh.visible = showSplat
    }
    if (sparkRef.current) sparkRef.current.visible = showSplat
    invalidate()
  }, [align, showSplat, invalidate])

  return null
}

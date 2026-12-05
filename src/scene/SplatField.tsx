import { useThree } from '@react-three/fiber'
import { SparkRenderer, SplatMesh } from '@sparkjsdev/spark'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { actions, usePlanner } from '../store'
import { toSparkType } from '../splats'

const yawAxis = new THREE.Vector3(0, 1, 0)
const flipAxis = new THREE.Vector3(1, 0, 0)

function applyAlign(mesh: SplatMesh, align: { x: number; y: number; z: number; yawDeg: number; scale: number; flipUpright: boolean }) {
  mesh.position.set(align.x, align.y, align.z)
  const yaw = new THREE.Quaternion().setFromAxisAngle(yawAxis, (align.yawDeg * Math.PI) / 180)
  const flip = new THREE.Quaternion()
  if (align.flipUpright) flip.setFromAxisAngle(flipAxis, Math.PI)
  mesh.quaternion.copy(yaw).multiply(flip)
  mesh.scale.setScalar(align.scale)
}

/** Gaussian splat of the yard, aligned with position, yaw, and scale. */
export function SplatField() {
  const { gl, scene, invalidate } = useThree()
  const align = usePlanner((s) => s.splatAlign)
  const upload = usePlanner((s) => s.splatUpload)
  const splatFile = usePlanner((s) => s.splatFile)
  const meshRef = useRef<SplatMesh | null>(null)
  const alignRef = useRef(align)
  alignRef.current = align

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
      onLoad: (loaded) => {
        if (disposed) return
        applyAlign(loaded, alignRef.current)
        const count = loaded.packedSplats?.numSplats ?? loaded.splats?.getNumSplats()
        actions.setSplatLabel(count != null ? `Loaded ${source.name} (${count.toLocaleString()} splats)` : `Loaded ${source.name}`)
        invalidate()
      },
    })
    mesh.frustumCulled = false
    applyAlign(mesh, alignRef.current)
    meshRef.current = mesh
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
      scene.remove(mesh)
      scene.remove(spark)
      mesh.dispose()
      spark.dispose()
      invalidate()
    }
  }, [upload, splatFile, gl, scene, invalidate])

  useEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    applyAlign(mesh, align)
    invalidate()
  }, [align, invalidate])

  return null
}

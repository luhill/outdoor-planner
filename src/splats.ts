import { SplatFileType } from '@sparkjsdev/spark'

export type SplatKind = 'ply' | 'splat'

export function splatKind(name: string): SplatKind | null {
  const ext = name.split(/[/\\]/).pop()?.split('.').pop()?.toLowerCase()
  if (ext === 'ply' || ext === 'splat') return ext
  return null
}

export function toSparkType(kind: SplatKind) {
  return kind === 'ply' ? SplatFileType.PLY : SplatFileType.SPLAT
}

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

/**
 * Short fingerprint of a splat file. Samples the ends and the middle so a large
 * capture does not get hashed in full. Not a cryptographic digest.
 */
export function fingerprintBytes(bytes: Uint8Array): string {
  let h = 0x811c9dc5
  const mix = (n: number) => {
    h ^= n & 0xff
    h = Math.imul(h, 0x01000193)
  }
  const size = bytes.length
  mix(size)
  mix(size >>> 8)
  mix(size >>> 16)
  mix(size >>> 24)
  const sample = (start: number, len: number) => {
    const end = Math.min(bytes.length, start + len)
    if (end <= start) return
    const step = Math.max(1, Math.floor((end - start) / 2048))
    for (let i = start; i < end; i += step) mix(bytes[i]!)
  }
  sample(0, 65536)
  if (size > 65536) sample(size - 65536, 65536)
  if (size > 196608) sample((size >> 1) - 32768, 65536)
  return (h >>> 0).toString(16).padStart(8, '0')
}

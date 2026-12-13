import { classifyTileMap, type TileMapKind } from './tileMaps'

const INCH = 0.0254

export type TilePackageFile = { name: string; url: string }

export type TilePackageIndexEntry = {
  id: string
  metadata: string
  files: TilePackageFile[]
}

export type TilePackage = {
  id: string
  folder: string
  name: string
  company: string
  /** Real-world size of one texture sheet, metres. From the package metadata. */
  widthM: number
  heightM: number
  /** Displacement maximum from the metadata, millimetres. */
  displacementMm: number
  maps: Partial<Record<TileMapKind, TilePackageFile>>
  previewUrl: string | null
}

export type ParsedTileMetadata = {
  name: string
  company: string
  widthM: number
  heightM: number
  displacementMm: number
}

/** Lengths in the tile packages are inches unless the text says otherwise. */
export function parseLengthToMeters(raw: string): number | null {
  const match = raw.trim().match(/(-?\d+(?:\.\d+)?)\s*([^\s\d]+)?/)
  if (!match) return null
  const n = Number(match[1])
  if (!Number.isFinite(n)) return null
  const unit = match[2] ?? ''
  const lower = unit.toLowerCase()
  if (lower === 'mm') return n / 1000
  if (lower === 'cm') return n / 100
  if (lower === 'm') return n
  if (
    lower === 'in' ||
    lower === 'inch' ||
    lower === 'inches' ||
    unit === '"' ||
    unit === "''" ||
    unit === '″' ||
    unit === '”' ||
    unit.includes('″') ||
    unit.includes('"')
  ) {
    return n * INCH
  }
  return null
}

/**
 * Reads a package metadata file. Field labels are matched; the folder layout is not.
 * Product and company are the first plain line under those headings.
 */
export function parseTileMetadata(text: string): ParsedTileMetadata {
  const lines = text.split(/\r?\n/)
  let section = ''
  let company = ''
  let name = ''
  let widthM = 0
  let heightM = 0
  let displacementM = 0
  for (const line of lines) {
    if (/^[A-Za-z][A-Za-z ]*:\s*$/.test(line)) {
      section = line.replace(':', '').trim().toLowerCase()
      continue
    }
    const labeled = line.match(/^\s*([A-Za-z][A-Za-z ]*):\s*(.+)\s*$/)
    if (labeled) {
      const key = labeled[1]!.trim().toLowerCase()
      const value = labeled[2]!.trim()
      const meters = parseLengthToMeters(value)
      if (key === 'width' && widthM === 0 && meters) widthM = meters
      else if (key === 'height' && heightM === 0 && meters) heightM = meters
      else if (key === 'maximum' && meters != null) displacementM = meters
      continue
    }
    if (!/^\s+\S/.test(line)) continue
    const value = line.trim()
    if (!value || value.includes('://')) continue
    if (section === 'company' && !company) company = value
    if (section === 'product' && !name) name = value
  }
  return { company, name, widthM, heightM, displacementMm: displacementM * 1000 }
}

/** Group one folder's files by the map names the app already understands. Previews are not maps. */
export function packageFromIndex(entry: TilePackageIndexEntry): TilePackage {
  const meta = parseTileMetadata(entry.metadata ?? '')
  const maps: TilePackage['maps'] = {}
  let previewUrl: string | null = null
  for (const file of entry.files ?? []) {
    const kind = classifyTileMap(file.name)
    if (kind) {
      if (!maps[kind]) maps[kind] = file
      continue
    }
    if (/sphere/i.test(file.name) && /preview/i.test(file.name)) previewUrl = file.url
    else if (!previewUrl && /preview/i.test(file.name)) previewUrl = file.url
  }
  const folder = entry.id
  return {
    id: `pkg:${folder}`,
    folder,
    name: meta.name || folder,
    company: meta.company,
    widthM: meta.widthM > 0 ? meta.widthM : 1,
    heightM: meta.heightM > 0 ? meta.heightM : 1,
    displacementMm: meta.displacementMm,
    maps,
    previewUrl,
  }
}

export async function fetchTilePackages(): Promise<TilePackage[]> {
  const res = await fetch('/textures/tiles/index.json')
  if (!res.ok) return []
  const data = (await res.json()) as { packages?: TilePackageIndexEntry[] }
  const entries = Array.isArray(data.packages) ? data.packages : []
  return entries
    .filter((entry) => entry && typeof entry.id === 'string')
    .map((entry) => packageFromIndex(entry))
    .filter((pkg) => Object.keys(pkg.maps).length > 0)
    .sort((a, b) => a.name.localeCompare(b.name))
}

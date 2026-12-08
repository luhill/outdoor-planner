/** URL for a file in public/models. Spaces and other characters stay in the name. */
export function libraryModelUrl(file: string) {
  return `/models/${encodeURIComponent(file)}`
}

/** A saved layout may point at a library file. Blob uploads and other URLs are not stored. */
export function libraryModelUrlOrNull(url: unknown): string | undefined {
  if (typeof url !== 'string' || !url.startsWith('/models/')) return undefined
  let name = ''
  try {
    name = decodeURIComponent(url.slice('/models/'.length))
  } catch {
    return undefined
  }
  if (!name || name.includes('/') || name.includes('\\') || name.includes('..')) return undefined
  if (!name.toLowerCase().endsWith('.glb')) return undefined
  return libraryModelUrl(name)
}

import { del, get, keys, set } from 'idb-keyval'

const PREFIX = 'img:'
const urlCache = new Map<string, string>()

export async function putImageBlob(id: string, blob: Blob): Promise<void> {
  await set(PREFIX + id, blob)
}

export async function getImageBlob(id: string): Promise<Blob | undefined> {
  return await get<Blob>(PREFIX + id)
}

export async function deleteImageBlob(id: string): Promise<void> {
  await del(PREFIX + id)
}

export async function allImageIds(): Promise<string[]> {
  const ks = await keys()
  return ks
    .filter(k => typeof k === 'string' && k.startsWith(PREFIX))
    .map(k => (k as string).slice(PREFIX.length))
}

export async function ensureImageUrl(id: string): Promise<string | undefined> {
  const cached = urlCache.get(id)
  if (cached) return cached
  const blob = await getImageBlob(id)
  if (!blob) return undefined
  const url = URL.createObjectURL(blob)
  urlCache.set(id, url)
  return url
}

export function peekImageUrl(id: string): string | undefined {
  return urlCache.get(id)
}

export function revokeImageUrl(id: string): void {
  const url = urlCache.get(id)
  if (url) {
    URL.revokeObjectURL(url)
    urlCache.delete(id)
  }
}

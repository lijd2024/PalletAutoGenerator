import { uid } from './id'
import type { CutoutConfig } from '../types'

export interface NewImageAsset {
  id: string
  name: string
  blob: Blob
}

export const DEFAULT_CUTOUT_ENDPOINT = 'http://localhost:7000/removebg'

export function isCutoutReady(cfg: CutoutConfig): boolean {
  if (cfg.provider === 'removebg') return Boolean(cfg.apiKey.trim())
  return Boolean(cfg.endpoint.trim())
}

export async function removeBackground(blob: Blob, cfg: CutoutConfig): Promise<Blob> {
  if (cfg.provider === 'removebg') {
    const fd = new FormData()
    fd.append('image_file', blob, 'image.png')
    fd.append('size', 'auto')
    const res = await fetch('https://api.remove.bg/v1.0/removebg', {
      method: 'POST',
      headers: { 'X-Api-Key': cfg.apiKey.trim() },
      body: fd
    })
    if (!res.ok) {
      const text = await res.text().catch(() => '')
      throw new Error(`抠图失败（${res.status}）：${text.slice(0, 140)}`)
    }
    return await res.blob()
  }

  const url = cfg.endpoint.trim().replace(/\/+$/, '')
  const fd = new FormData()
  fd.append('image_file', blob, 'image.png')
  const res = await fetch(url, { method: 'POST', body: fd })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`抠图失败（${res.status}）：${text.slice(0, 140)}`)
  }
  return await res.blob()
}

const MAX_SIDE = 1600

export async function fileToImageAsset(file: File): Promise<NewImageAsset> {
  const id = uid()
  const bitmap = await tryCreateBitmap(file)
  let blob: Blob = file
  if (bitmap) {
    if (bitmap.width > MAX_SIDE || bitmap.height > MAX_SIDE) {
      const scale = Math.min(MAX_SIDE / bitmap.width, MAX_SIDE / bitmap.height)
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(bitmap.width * scale))
      canvas.height = Math.max(1, Math.round(bitmap.height * scale))
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
        const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg'
        blob = await canvasToBlob(canvas, type, 0.9)
      }
    }
    bitmap.close()
  }
  return { id, name: file.name, blob }
}

async function tryCreateBitmap(file: File): Promise<ImageBitmap | null> {
  try {
    return await createImageBitmap(file)
  } catch {
    return null
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise(resolve => {
    canvas.toBlob(b => resolve(b ?? new Blob()), type, quality)
  })
}

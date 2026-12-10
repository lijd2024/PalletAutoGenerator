import type { AppSettings, CustomTemplate, Product } from '../types'
import { loadCustomTemplates, saveCustomTemplates } from './customTemplates'
import { loadCompany, loadProducts, loadSettings, saveCompany, saveProducts, saveSettings } from './storage'
import { allImageIds, deleteImageBlob, getImageBlob, putImageBlob } from './imageStore'

export interface BackupFile {
  version: 1
  exportedAt: string
  products: Product[]
  customTemplates: CustomTemplate[]
  settings: AppSettings
  company: string
  images: Array<{ id: string; dataUrl: string }>
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('读取图片数据失败'))
    reader.readAsDataURL(blob)
  })
}

function blobToText(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('读取备份文件失败'))
    reader.readAsText(blob)
  })
}

export async function buildBackup(): Promise<BackupFile> {
  const ids = await allImageIds()
  const images: BackupFile['images'] = []
  for (const id of ids) {
    const blob = await getImageBlob(id)
    if (blob) images.push({ id, dataUrl: await blobToDataUrl(blob) })
  }
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    products: loadProducts() ?? [],
    customTemplates: loadCustomTemplates(),
    settings: loadSettings(),
    company: loadCompany(),
    images
  }
}

export function downloadBackup(data: BackupFile): void {
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `货盘备份-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}

export async function applyBackup(
  file: Blob
): Promise<{ products: number; templates: number; images: number }> {
  const text = await blobToText(file)
  let data: BackupFile
  try {
    data = JSON.parse(text) as BackupFile
  } catch {
    throw new Error('备份文件格式错误（不是有效的 JSON）')
  }
  if (data.version !== 1 || !Array.isArray(data.products)) {
    throw new Error('备份文件版本不匹配或已损坏')
  }

  const existing = await allImageIds()
  for (const id of existing) {
    await deleteImageBlob(id)
  }

  let images = 0
  for (const img of data.images ?? []) {
    if (!img?.id || typeof img.dataUrl !== 'string') continue
    try {
      const blob = await (await fetch(img.dataUrl)).blob()
      await putImageBlob(img.id, blob)
      images++
    } catch {
      continue
    }
  }

  saveProducts(data.products)
  saveCustomTemplates(data.customTemplates ?? [])
  if (data.settings) saveSettings(data.settings)
  saveCompany(data.company ?? '')

  return {
    products: data.products.length,
    templates: (data.customTemplates ?? []).length,
    images
  }
}

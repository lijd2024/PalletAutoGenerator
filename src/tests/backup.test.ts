import { beforeEach, describe, expect, test, vi } from 'vitest'
import type { CustomTemplate, Product } from '../types'

vi.mock('../lib/imageStore', () => {
  const store = new Map<string, Blob>()
  return {
    putImageBlob: vi.fn(async (id: string, b: Blob) => {
      store.set(id, b)
    }),
    getImageBlob: vi.fn(async (id: string) => store.get(id)),
    deleteImageBlob: vi.fn(async (id: string) => {
      store.delete(id)
    }),
    allImageIds: vi.fn(async () => Array.from(store.keys())),
    ensureImageUrl: vi.fn(async () => undefined),
    peekImageUrl: vi.fn(() => undefined),
    revokeImageUrl: vi.fn(() => undefined)
  }
})

import { getImageBlob, putImageBlob } from '../lib/imageStore'
import { applyBackup, buildBackup, type BackupFile } from '../lib/backup'
import { loadCustomTemplates, saveCustomTemplates } from '../lib/customTemplates'
import { loadCompany, loadProducts, saveCompany, saveProducts, saveSettings } from '../lib/storage'

function makeProduct(): Product {
  return {
    id: 'p1',
    itemNo: 'DO-001',
    name: '荷兰锅',
    nameEn: 'Dutch Oven',
    series: '珐琅系列',
    colorsText: '红色',
    colors: [{ name: '红色', hex: '#C93B2C' }],
    images: [{ id: 'img-1', name: 'main.png' }],
    specs: [{ id: 's1', model: '20cm', price1: 61 }],
    minQty: 0,
    priceNote: '裸锅出厂价',
    tradeTerms: 'EXW, FOB',
    validDays: '30 days',
    titleEn: 'Dutch Oven',
    tagline: 'tagline',
    taglineCn: '中文副文案',
    points: [{ title: 'a', desc: 'b' }],
    pointsCn: [{ title: '甲', desc: '乙' }],
    colorsEnText: 'red',
    theme: 'classic',
    layout: 'classic',
    updatedAt: Date.now()
  }
}

function makeTemplate(): CustomTemplate {
  return {
    id: 'ct1',
    name: '模板',
    backgroundId: 'bg-1',
    backgroundColor: '#fff',
    placeholders: [{ id: 'ph1', type: 'title', x: 0, y: 0, w: 100, h: 40 }],
    createdAt: Date.now()
  }
}

beforeEach(() => {
  localStorage.clear()
})

describe('backup 备份与恢复', () => {
  test('buildBackup 收集产品/模板/设置/公司名/图片', async () => {
    await putImageBlob('img-1', new Blob(['abc']))
    await putImageBlob('bg-1', new Blob(['bgdata']))
    saveProducts([makeProduct()])
    saveCustomTemplates([makeTemplate()])
    saveSettings({ ai: null, cutout: { provider: 'custom', apiKey: '', endpoint: 'http://localhost:7000/removebg' } })
    saveCompany('ABC Ltd')

    const b = await buildBackup()
    expect(b.version).toBe(1)
    expect(b.products).toHaveLength(1)
    expect(b.customTemplates).toHaveLength(1)
    expect(b.company).toBe('ABC Ltd')
    expect(b.settings.cutout.provider).toBe('custom')
    const ids = b.images.map(i => i.id).sort()
    expect(ids).toEqual(['bg-1', 'img-1'])
    expect(b.images.every(i => i.dataUrl.startsWith('data:'))).toBe(true)
  })

  test('applyBackup 完整恢复数据与图片', async () => {
    saveProducts([makeProduct()])
    saveCustomTemplates([makeTemplate()])
    saveCompany('ABC Ltd')
    await putImageBlob('img-1', new Blob(['abc']))
    await putImageBlob('bg-1', new Blob(['bgdata']))
    const source = await buildBackup()
    const json = JSON.stringify(source)
    const file = new File([json], 'backup.json', { type: 'application/json' })

    localStorage.clear()
    await putImageBlob('orphan', new Blob(['junk']))

    const r = await applyBackup(file)
    expect(r.products).toBe(1)
    expect(r.templates).toBe(1)
    expect(r.images).toBe(2)

    const restored = loadProducts()
    expect(restored).toHaveLength(1)
    expect(restored![0].name).toBe('荷兰锅')
    expect(loadCustomTemplates()[0].backgroundId).toBe('bg-1')
    expect(loadCompany()).toBe('ABC Ltd')
    const restoredBlob = await getImageBlob('img-1')
    expect(restoredBlob).not.toBeNull()
    expect(await getImageBlob('orphan')).toBeUndefined()
  })

  test('损坏 JSON 与错误版本被拒绝', async () => {
    const bad1 = new File(['not json'], 'b.json', { type: 'application/json' })
    await expect(applyBackup(bad1)).rejects.toThrow('JSON')

    const bad2 = new File([JSON.stringify({ version: 9 })], 'b.json', { type: 'application/json' })
    await expect(applyBackup(bad2)).rejects.toThrow('版本')
  })

  test('备份往返不丢字段', async () => {
    saveProducts([makeProduct()])
    const b: BackupFile = await buildBackup()
    expect(b.products[0].images).toEqual([{ id: 'img-1', name: 'main.png' }])
    expect(b.products[0].specs[0].price1).toBe(61)
  })
})

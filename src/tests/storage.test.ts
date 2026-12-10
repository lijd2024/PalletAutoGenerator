import { describe, expect, test } from 'vitest'
import { loadProducts, loadSettings, saveProducts, saveSettings } from '../lib/storage'
import { demoProduct } from '../lib/product-factory'
import type { Product } from '../types'

describe('products storage', () => {
  test('保存后可原样读回', () => {
    localStorage.clear()
    const p: Product = demoProduct()
    saveProducts([p])
    const list = loadProducts()
    expect(list).not.toBeNull()
    expect(list).toHaveLength(1)
    expect(list![0].id).toBe(p.id)
    expect(list![0].specs).toHaveLength(5)
    expect(list![0].colors).toHaveLength(6)
  })

  test('空存储返回 null', () => {
    localStorage.clear()
    expect(loadProducts()).toBeNull()
  })
})

describe('settings storage', () => {
  test('读写往返', () => {
    localStorage.clear()
    saveSettings({
      ai: { baseURL: 'https://x/v1', apiKey: 'k', model: 'm' },
      cutout: { provider: 'custom', apiKey: '', endpoint: 'http://localhost:7000/removebg' }
    })
    const s = loadSettings()
    expect(s.ai?.apiKey).toBe('k')
    expect(s.cutout.provider).toBe('custom')
    expect(s.cutout.endpoint).toBe('http://localhost:7000/removebg')
  })

  test('旧版 removeBgApiKey 自动迁移为 removebg provider', () => {
    localStorage.clear()
    localStorage.setItem(
      'palgen.settings.v1',
      JSON.stringify({ ai: null, removeBgApiKey: 'legacy-key' })
    )
    const s = loadSettings()
    expect(s.cutout.provider).toBe('removebg')
    expect(s.cutout.apiKey).toBe('legacy-key')
  })

  test('缺省值为自部署端点', () => {
    localStorage.clear()
    const s = loadSettings()
    expect(s.ai).toBeNull()
    expect(s.cutout.provider).toBe('custom')
    expect(s.cutout.endpoint).toBe('http://localhost:7000/removebg')
  })
})

import { describe, expect, test } from 'vitest'
import { generateCopyFallback } from '../lib/copy'
import { blankProduct, demoProduct } from '../lib/product-factory'

describe('generateCopyFallback', () => {
  test('珐琅系列命中对应文案', () => {
    const p = demoProduct()
    const copy = generateCopyFallback(p)
    expect(copy.title).toBe('Dutch Oven')
    expect(copy.tagline).toContain('Enamel')
    expect(copy.points).toHaveLength(3)
    expect(copy.points[0].title).not.toBe('')
  })

  test('不锈钢系列命中对应文案', () => {
    const p = blankProduct()
    p.name = '汤锅'
    p.series = '不锈钢系列'
    const copy = generateCopyFallback(p)
    expect(copy.tagline).toContain('Stainless Steel')
  })

  test('未知系列走默认文案', () => {
    const p = blankProduct()
    const copy = generateCopyFallback(p)
    expect(copy.title).toBe('Product')
    expect(copy.points).toHaveLength(3)
  })

  test('英文名优先作为标题', () => {
    const p = blankProduct()
    p.name = '煎盘'
    p.nameEn = 'Frying Pan'
    expect(generateCopyFallback(p).title).toBe('Frying Pan')
  })
})

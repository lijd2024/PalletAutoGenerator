import { describe, expect, test } from 'vitest'
import { cnFallback, localizedContent, resolveLang } from '../lib/i18n'
import { demoProduct, blankProduct } from '../lib/product-factory'

describe('resolveLang', () => {
  test('未设置时按币种推断：CNY→zh，USD→en', () => {
    expect(resolveLang(undefined)).toBe('zh')
    expect(resolveLang({ currency: 'CNY' })).toBe('zh')
    expect(resolveLang({ currency: 'USD' })).toBe('en')
  })

  test('显式 lang 优先于币种', () => {
    expect(resolveLang({ currency: 'USD', lang: 'zh' })).toBe('zh')
    expect(resolveLang({ currency: 'CNY', lang: 'en' })).toBe('en')
  })
})

describe('localizedContent', () => {
  test('中文版：主标题=中文名，副标题=英文名，色卡显示中文名', () => {
    const p = demoProduct()
    const L = localizedContent(p, 'zh')
    expect(L.title).toBe('荷兰锅 / 汤锅')
    expect(L.subtitle).toBe('Dutch Oven')
    expect(L.tagline).toBe('珐琅铸铁锅，为日常美食烹饪而生')
    expect(L.points[0].title).toBe('釉面工艺')
    expect(L.colorNames[0]).toBe('红色')
  })

  test('英文版：主标题=英文标题，色卡使用英文名（按顺序对齐）', () => {
    const p = demoProduct()
    const L = localizedContent(p, 'en')
    expect(L.title).toBe('Dutch Oven')
    expect(L.subtitle).toBe('荷兰锅 / 汤锅')
    expect(L.tagline).toBe('Enameled Cast Iron Dutch Oven for Everyday Gourmet Cooking')
    expect(L.points[0].title).toBe('Premium Enamel Finish')
    expect(L.colorNames).toEqual(['red', 'orange', 'white', 'grey', 'black', 'royal blue'])
  })

  test('英文色卡名数量不足时回退中文名', () => {
    const p = demoProduct()
    p.colorsEnText = 'red'
    const L = localizedContent(p, 'en')
    expect(L.colorNames[0]).toBe('red')
    expect(L.colorNames[1]).toBe('橙色')
  })

  test('中文字段为空时走中文规则兜底', () => {
    const p = blankProduct()
    p.name = '汤锅'
    p.series = '珐琅系列'
    const L = localizedContent(p, 'zh')
    expect(L.tagline).toBe(cnFallback(p).tagline)
    expect(L.points).toHaveLength(3)
    expect(L.points[0].title).not.toBe('')
  })
})

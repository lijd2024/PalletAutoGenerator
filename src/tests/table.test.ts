import { describe, expect, test } from 'vitest'
import { buildColumns, buildThumbs, cellValue } from '../lib/table'
import { demoProduct } from '../lib/product-factory'
import type { SpecRow } from '../types'

const ctxCNY = { currency: 'CNY' as const, rate: 7.2, rounding: 'exact' as const }
const ctxUSD = { currency: 'USD' as const, rate: 7.2, rounding: 'charm99' as const }

const fullSpec: SpecRow = {
  id: 's1',
  model: '20cm',
  height: 9,
  price1: 61,
  price2: 56,
  netWeight: 3.1,
  qtyPerBox: 4,
  boxSize: '49*27.5*27',
  grossWeight: 14.9
}

describe('buildColumns', () => {
  test('设置分界数量时输出双价格列', () => {
    const cols = buildColumns(100)
    expect(cols.map(c => c.key)).toEqual([
      'model',
      'height',
      'price1',
      'price2',
      'netWeight',
      'qtyPerBox',
      'boxSize',
      'grossWeight'
    ])
    expect(cols[2].label).toBe('< 100')
    expect(cols[3].label).toBe('≥ 100')
  })

  test('中文表头', () => {
    const cols = buildColumns(100, 'zh')
    expect(cols.map(c => c.label)).toEqual([
      '型号',
      '高度(cm)',
      '<100件',
      '≥100件',
      '单重(kg)',
      '装箱量',
      '箱规',
      '毛重(kg)'
    ])
    expect(buildColumns(0, 'zh').find(c => c.key === 'priceAny')?.label).toBe('价格')
  })

  test('未设置分界数量时输出单价格列', () => {
    const cols = buildColumns(0)
    expect(cols.map(c => c.key)).toContain('priceAny')
    expect(cols.find(c => c.key === 'priceAny')?.label).toBe('PRICE')
    expect(cols.map(c => c.key)).not.toContain('price1')
  })
})

describe('cellValue', () => {
  test('数值与文本格式化', () => {
    expect(cellValue(fullSpec, 'model', ctxCNY)).toBe('20cm')
    expect(cellValue(fullSpec, 'height', ctxCNY)).toBe('9')
    expect(cellValue(fullSpec, 'netWeight', ctxCNY)).toBe('3.1')
    expect(cellValue(fullSpec, 'boxSize', ctxCNY)).toBe('49*27.5*27')
    expect(cellValue(fullSpec, 'grossWeight', ctxCNY)).toBe('14.9')
  })

  test('人民币价格', () => {
    expect(cellValue(fullSpec, 'price1', ctxCNY)).toBe('¥61')
    expect(cellValue(fullSpec, 'price2', ctxCNY)).toBe('¥56')
    expect(cellValue(fullSpec, 'priceAny', ctxCNY)).toBe('¥61')
  })

  test('美金价格按取整规则换算', () => {
    expect(cellValue(fullSpec, 'price1', ctxUSD)).toBe('$8.99')
    expect(cellValue(fullSpec, 'price2', ctxUSD)).toBe('$7.99')
  })

  test('缺失字段显示占位符', () => {
    const empty: SpecRow = { id: 's2', model: '' }
    expect(cellValue(empty, 'model', ctxCNY)).toBe('—')
    expect(cellValue(empty, 'price1', ctxCNY)).toBe('—')
    expect(cellValue(empty, 'height', ctxCNY)).toBe('—')
    expect(cellValue(empty, 'anything', ctxCNY)).toBe('—')
  })
})

describe('buildThumbs 缩略图优先级', () => {
  test('颜色图存在时仅输出颜色图（与色卡一一对应）', () => {
    const p = demoProduct()
    p.colors = [
      { name: '红色', hex: '#C93B2C', imageId: 'c1' },
      { name: '白色', hex: '#FFFFFF' }
    ]
    p.specs[0].imageId = 's1'
    p.images = [
      { id: 'main', name: 'main.png' },
      { id: 'e1', name: 'e1.png' },
      { id: 'e2', name: 'e2.png' }
    ]
    expect(buildThumbs(p, 7)).toEqual(['c1'])
  })

  test('排除颜色图时仅含规格图与附加图', () => {
    const p = demoProduct()
    p.colors = [{ name: '红色', hex: '#C93B2C', imageId: 'c1' }]
    p.specs[0].imageId = 's1'
    p.images = [
      { id: 'main', name: 'main.png' },
      { id: 'e1', name: 'e1.png' }
    ]
    expect(buildThumbs(p, 7, false, false)).toEqual(['s1', 'e1'])
  })

  test('无配图时回退为附加产品图', () => {
    const p = demoProduct()
    p.images = [
      { id: 'main', name: 'main.png' },
      { id: 'e1', name: 'e1.png' }
    ]
    expect(buildThumbs(p, 7)).toEqual(['e1'])
  })

  test('去重与上限', () => {
    const p = demoProduct()
    p.colors = [
      { name: '红色', hex: '#C93B2C', imageId: 'x1' },
      { name: '橙色', hex: '#E67E22', imageId: 'x1' }
    ]
    p.images = []
    expect(buildThumbs(p, 7)).toEqual(['x1'])
    const many = Array.from({ length: 10 }, (_, i) => ({
      name: `c${i}`,
      hex: '#999999',
      imageId: `v${i}`
    }))
    p.colors = many
    p.images = []
    expect(buildThumbs(p, 7)).toHaveLength(7)
    expect(buildThumbs(p, 7)[0]).toBe('v0')
  })
})

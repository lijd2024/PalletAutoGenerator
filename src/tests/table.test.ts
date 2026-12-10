import { describe, expect, test } from 'vitest'
import { buildColumns, cellValue } from '../lib/table'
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

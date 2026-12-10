import { describe, expect, test } from 'vitest'
import { convertPrice, formatPrice, round2 } from '../lib/price'

describe('convertPrice', () => {
  test('CNY 保持原价（保留两位）', () => {
    expect(convertPrice(61, 'CNY', 7.2, 'exact')).toBe(61)
    expect(convertPrice(61.555, 'CNY', 7.2, 'exact')).toBe(61.56)
  })

  test('USD exact 原值换算', () => {
    expect(convertPrice(72, 'USD', 7.2, 'exact')).toBe(10)
    expect(round2(convertPrice(61, 'USD', 7.2, 'exact'))).toBe(8.47)
  })

  test('USD ceil 进位取整', () => {
    expect(convertPrice(61, 'USD', 7.2, 'ceil')).toBe(9)
    expect(convertPrice(64.8, 'USD', 7.2, 'ceil')).toBe(9)
    expect(convertPrice(72, 'USD', 7.2, 'ceil')).toBe(10)
  })

  test('USD charm99 尾数 .99', () => {
    expect(convertPrice(61, 'USD', 7.2, 'charm99')).toBe(8.99)
    expect(convertPrice(72, 'USD', 7.2, 'charm99')).toBe(9.99)
    expect(convertPrice(70, 'USD', 7.2, 'charm99')).toBe(9.99)
  })

  test('USD charm90 尾数 .90', () => {
    expect(convertPrice(61, 'USD', 7.2, 'charm90')).toBe(8.9)
    expect(convertPrice(65.7, 'USD', 7.2, 'charm90')).toBe(9.9)
  })

  test('汇率非法时按 1 处理', () => {
    expect(convertPrice(72, 'USD', 0, 'exact')).toBe(72)
    expect(convertPrice(72, 'USD', -5, 'exact')).toBe(72)
  })

  test('非法价格返回 NaN', () => {
    expect(Number.isNaN(convertPrice(NaN, 'USD', 7.2, 'exact'))).toBe(true)
  })
})

describe('formatPrice', () => {
  test('CNY 去尾零', () => {
    expect(formatPrice(61, 'CNY')).toBe('¥61')
    expect(formatPrice(61.5, 'CNY')).toBe('¥61.5')
  })

  test('USD 两位小数', () => {
    expect(formatPrice(8.99, 'USD')).toBe('$8.99')
    expect(formatPrice(10, 'USD')).toBe('$10.00')
  })

  test('非法值显示占位符', () => {
    expect(formatPrice(NaN, 'USD')).toBe('—')
    expect(formatPrice(Infinity, 'CNY')).toBe('—')
  })
})

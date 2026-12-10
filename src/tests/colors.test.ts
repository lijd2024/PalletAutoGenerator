import { describe, expect, test } from 'vitest'
import { colorHex, parseColors } from '../lib/colors'

describe('parseColors', () => {
  test('按多种分隔符拆分', () => {
    const list = parseColors('红色/白色、宝蓝，黑色|银灰')
    expect(list.map(c => c.name)).toEqual(['红色', '白色', '宝蓝', '黑色', '银灰'])
  })

  test('忽略空白片段', () => {
    expect(parseColors('红色/// 白色')).toHaveLength(2)
    expect(parseColors('')).toHaveLength(0)
    expect(parseColors('   ')).toHaveLength(0)
  })
})

describe('colorHex', () => {
  test('常见颜色命中色板', () => {
    expect(colorHex('红色')).toBe('#C93B2C')
    expect(colorHex('红色')).toBe(colorHex('红'))
    expect(colorHex('白色')).toBe('#FFFFFF')
    expect(colorHex('黑色')).toBe('#1E1E1E')
    expect(colorHex('宝蓝色')).toBe('#1F4FA8')
    expect(colorHex('灰色')).toBe('#9AA0A6')
  })

  test('未知颜色返回中性回退色', () => {
    expect(colorHex('薄荷绿')).toBe('#A79E93')
    expect(colorHex('')).toBe('#A79E93')
  })
})

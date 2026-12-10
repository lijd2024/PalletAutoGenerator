import { describe, expect, test } from 'vitest'
import {
  estimateTextWidth,
  fitColorsFont,
  fitPointsFont,
  fitSingleLine,
  fitTermsFont,
  fitWrapped,
  wrapLineCount
} from '../lib/fit'

describe('estimateTextWidth', () => {
  test('中文字符宽度大于英文', () => {
    const fs = 20
    expect(estimateTextWidth('翠', fs)).toBe(fs)
    expect(estimateTextWidth('a', fs)).toBeLessThan(fs)
  })

  test('宽度随字号线性增长', () => {
    expect(estimateTextWidth('Dutch Oven', 40)).toBeCloseTo(estimateTextWidth('Dutch Oven', 20) * 2, 6)
  })
})

describe('fitSingleLine', () => {
  test('宽度足够时保持原字号', () => {
    const fit = fitSingleLine('Dutch Oven', 600, 56, 18)
    expect(fit.fontSize).toBe(56)
    expect(fit.ellipsis).toBe(false)
  })

  test('超宽时缩小字号', () => {
    const fit = fitSingleLine('GREEN JADE', 200, 56, 18)
    expect(fit.fontSize).toBeLessThan(56)
    expect(fit.fontSize).toBeGreaterThanOrEqual(18)
  })

  test('到下限仍放不下则标记省略号', () => {
    const fit = fitSingleLine('EXTRA LONG PRODUCT TITLE TEXT', 80, 56, 18)
    expect(fit.ellipsis).toBe(true)
    expect(fit.fontSize).toBe(18)
  })
})

describe('wrapLineCount', () => {
  test('短文本单行', () => {
    expect(wrapLineCount('翡翠', 20, 600)).toBe(1)
  })

  test('长中文按宽度折行', () => {
    const text = '一'.repeat(30)
    expect(wrapLineCount(text, 20, 200)).toBe(3)
  })
})

describe('fitWrapped', () => {
  test('空间足够保持原字号', () => {
    const fit = fitWrapped('Enameled Cast Iron Dutch Oven', 600, 200, 1.4, 22, 12)
    expect(fit.fontSize).toBe(22)
    expect(fit.ellipsis).toBe(false)
  })

  test('高度不够时缩小字号', () => {
    const long = 'Enameled Cast Iron Dutch Oven for Everyday Gourmet Cooking and Professional Kitchens'
    const fit = fitWrapped(long, 200, 60, 1.4, 22, 12)
    expect(fit.fontSize).toBeLessThan(22)
  })
})

describe('fitTermsFont', () => {
  test('宽松区域保持原字号', () => {
    expect(fitTermsFont(500, 120, false, 'EXW, FOB', 20)).toBe(20)
  })

  test('紧凑区域自动缩小（用户截图场景）', () => {
    const fs = fitTermsFont(300, 50, false, 'EXW, FOB', 40)
    expect(fs).toBeLessThan(40)
    expect(fs).toBeGreaterThanOrEqual(10)
  })
})

describe('fitPointsFont / fitColorsFont', () => {
  test('卖点字号随区域缩小', () => {
    const points = [
      { title: 'Premium Enamel Finish', desc: 'Durable, smooth and easy to clean' },
      { title: 'Excellent Heat Retention', desc: 'Even heating for better flavor' },
      { title: 'Versatile Use', desc: 'Stovetop, oven and induction compatible' }
    ]
    const loose = fitPointsFont(1296, 120, false, points, 18)
    const tight = fitPointsFont(360, 70, false, points, 18)
    expect(loose).toBe(18)
    expect(tight).toBeLessThan(18)
  })

  test('色卡字号随区域缩小', () => {
    const names = ['红色', '橙色', '白色', '灰色', '黑色', '宝蓝色']
    expect(fitColorsFont(700, 60, names, 16)).toBe(16)
    expect(fitColorsFont(300, 30, names, 16)).toBeLessThan(16)
  })
})

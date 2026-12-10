import { describe, expect, test } from 'vitest'
import { MAX_ROWS_COMPACT, MAX_ROWS_STANDARD, paginateSpecs } from '../lib/pagination'
import type { SpecRow } from '../types'

function rows(n: number): SpecRow[] {
  return Array.from({ length: n }, (_, i) => ({ id: `r${i + 1}`, model: `${i + 1}cm` }))
}

describe('paginateSpecs', () => {
  test('空规格返回单页占位行', () => {
    const pages = paginateSpecs([])
    expect(pages).toHaveLength(1)
    expect(pages[0].rows).toHaveLength(1)
    expect(pages[0].tier).toBe('standard')
  })

  test('少于等于标准行数：单页 standard', () => {
    for (const n of [1, MAX_ROWS_STANDARD]) {
      const pages = paginateSpecs(rows(n))
      expect(pages).toHaveLength(1)
      expect(pages[0].tier).toBe('standard')
      expect(pages[0].rows).toHaveLength(n)
    }
  })

  test('标准+1 到紧凑上限：单页 compact', () => {
    const pages = paginateSpecs(rows(MAX_ROWS_STANDARD + 1))
    expect(pages).toHaveLength(1)
    expect(pages[0].tier).toBe('compact')

    const pages2 = paginateSpecs(rows(MAX_ROWS_COMPACT))
    expect(pages2).toHaveLength(1)
    expect(pages2[0].tier).toBe('compact')
  })

  test('超过紧凑上限：按紧凑上限分多页', () => {
    const n = MAX_ROWS_COMPACT * 2 + 3
    const pages = paginateSpecs(rows(n))
    expect(pages).toHaveLength(3)
    expect(pages[0].rows).toHaveLength(MAX_ROWS_COMPACT)
    expect(pages[1].rows).toHaveLength(MAX_ROWS_COMPACT)
    expect(pages[2].rows).toHaveLength(3)
    expect(pages.map(p => p.index)).toEqual([0, 1, 2])
    expect(pages.every(p => p.total === 3)).toBe(true)
    expect(pages.every(p => p.tier === 'compact')).toBe(true)
    expect(pages[0].rows[0].id).toBe('r1')
    expect(pages[1].rows[0].id).toBe(`r${MAX_ROWS_COMPACT + 1}`)
  })

  test('紧凑上限 +1 恰好触发分页', () => {
    const pages = paginateSpecs(rows(MAX_ROWS_COMPACT + 1))
    expect(pages).toHaveLength(2)
    expect(pages[0].rows).toHaveLength(MAX_ROWS_COMPACT)
    expect(pages[1].rows).toHaveLength(1)
  })

  test('极简版式：行数上限放宽到 10/14', () => {
    const pages10 = paginateSpecs(rows(10), 'minimal')
    expect(pages10).toHaveLength(1)
    expect(pages10[0].tier).toBe('standard')

    const pages11 = paginateSpecs(rows(11), 'minimal')
    expect(pages11).toHaveLength(1)
    expect(pages11[0].tier).toBe('compact')

    const pages14 = paginateSpecs(rows(14), 'minimal')
    expect(pages14).toHaveLength(1)
    expect(pages14[0].tier).toBe('compact')

    const pages15 = paginateSpecs(rows(15), 'minimal')
    expect(pages15).toHaveLength(2)
    expect(pages15[0].rows).toHaveLength(14)
    expect(pages15[1].rows).toHaveLength(1)
  })

  test('极简版式大量规格分页总量少于经典版式', () => {
    const n = 28
    const minimal = paginateSpecs(rows(n), 'minimal')
    const classic = paginateSpecs(rows(n), 'classic')
    expect(minimal.length).toBeLessThan(classic.length)
    expect(minimal.length).toBe(2)
  })
})

import { describe, expect, test } from 'vitest'
import {
  DEFAULT_SLOT_FONT,
  findCustomTemplate,
  fitTableRows,
  loadCustomTemplates,
  removeCustomTemplate,
  saveCustomTemplates,
  upsertCustomTemplate
} from '../lib/customTemplates'
import type { CustomTemplate, SpecRow } from '../types'

function makeTemplate(overrides: Partial<CustomTemplate> = {}): CustomTemplate {
  return {
    id: 'tpl-1',
    name: '测试模板',
    backgroundColor: '#efe6d8',
    placeholders: [
      { id: 'p1', type: 'title', x: 80, y: 60, w: 700, h: 80, fontSize: 56 },
      { id: 'p2', type: 'table', x: 80, y: 700, w: 1296, h: 260, fontSize: 18 }
    ],
    createdAt: Date.now(),
    ...overrides
  }
}

describe('customTemplates storage', () => {
  test('保存后可读回，空存储返回空数组', () => {
    localStorage.clear()
    expect(loadCustomTemplates()).toEqual([])
    const t = makeTemplate()
    saveCustomTemplates([t])
    const list = loadCustomTemplates()
    expect(list).toHaveLength(1)
    expect(list[0].id).toBe('tpl-1')
    expect(list[0].placeholders).toHaveLength(2)
  })

  test('upsert 新增与更新', () => {
    const t = makeTemplate()
    let list = upsertCustomTemplate([], t)
    expect(list).toHaveLength(1)
    const updated = { ...t, name: '改名' }
    list = upsertCustomTemplate(list, updated)
    expect(list).toHaveLength(1)
    expect(list[0].name).toBe('改名')
  })

  test('remove 与 find', () => {
    const a = makeTemplate()
    const b = makeTemplate({ id: 'tpl-2', name: '另一个' })
    let list = upsertCustomTemplate(upsertCustomTemplate([], a), b)
    expect(findCustomTemplate(list, 'tpl-2')?.name).toBe('另一个')
    expect(findCustomTemplate(list, undefined)).toBeUndefined()
    expect(findCustomTemplate(list, 'missing')).toBeUndefined()
    list = removeCustomTemplate(list, 'tpl-1')
    expect(list).toHaveLength(1)
    expect(list[0].id).toBe('tpl-2')
  })

  test('默认字号表', () => {
    expect(DEFAULT_SLOT_FONT.title).toBe(56)
    expect(DEFAULT_SLOT_FONT.table).toBe(18)
  })
})

describe('fitTableRows 表格自适应', () => {
  const rows = (n: number): SpecRow[] =>
    Array.from({ length: n }, (_, i) => ({ id: `r${i}`, model: `${i + 1}cm` }))

  test('行数少时保持原字号不截断', () => {
    const fit = fitTableRows({ h: 400, fontSize: 18 }, rows(5))
    expect(fit.fontSize).toBe(18)
    expect(fit.truncated).toBe(false)
    expect(fit.rows).toHaveLength(5)
    expect(fit.omitted).toBe(0)
  })

  test('行数多时缩到最小字号并截断', () => {
    const fit = fitTableRows({ h: 200, fontSize: 18 }, rows(30))
    expect(fit.fontSize).toBe(10)
    expect(fit.truncated).toBe(true)
    expect(fit.rows.length).toBeLessThan(30)
    expect(fit.omitted).toBe(30 - fit.rows.length)
  })

  test('标准字号恰好容纳时不缩放', () => {
    const fit = fitTableRows({ h: 560, fontSize: 18 }, rows(12))
    expect(fit.fontSize).toBe(18)
    expect(fit.truncated).toBe(false)
    expect(fit.rows).toHaveLength(12)
  })

  test('略超容量时自动缩小字号放下全部行', () => {
    const fit = fitTableRows({ h: 560, fontSize: 18 }, rows(14))
    expect(fit.fontSize).toBeLessThan(18)
    expect(fit.truncated).toBe(false)
    expect(fit.rows).toHaveLength(14)
  })

  test('区域过小时至少保留 1 行', () => {
    const fit = fitTableRows({ h: 40, fontSize: 18 }, rows(3))
    expect(fit.rows).toHaveLength(1)
    expect(fit.truncated).toBe(true)
  })
})

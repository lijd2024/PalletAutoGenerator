import type { LayoutId, SpecRow } from '../types'

export type PageTier = 'standard' | 'compact'

export interface TemplatePage {
  rows: SpecRow[]
  index: number
  total: number
  tier: PageTier
}

interface LayoutLimits {
  standard: number
  compact: number
}

const LIMITS: Record<LayoutId, LayoutLimits> = {
  classic: { standard: 6, compact: 8 },
  gallery: { standard: 6, compact: 8 },
  minimal: { standard: 10, compact: 14 }
}

export const MAX_ROWS_STANDARD = 6
export const MAX_ROWS_COMPACT = 8

const EMPTY_ROW: SpecRow = { id: 'empty-row', model: '' }

function chunk(rows: SpecRow[], size: number, tier: PageTier): TemplatePage[] {
  const chunks: SpecRow[][] = []
  for (let i = 0; i < rows.length; i += size) {
    chunks.push(rows.slice(i, i + size))
  }
  return chunks.map((r, i) => ({ rows: r, index: i, total: chunks.length, tier }))
}

export function paginateSpecs(specs: SpecRow[], layout: LayoutId = 'classic'): TemplatePage[] {
  const limits = LIMITS[layout] ?? LIMITS.classic
  const rows = specs.length ? specs : [EMPTY_ROW]
  if (rows.length <= limits.standard) {
    return [{ rows, index: 0, total: 1, tier: 'standard' }]
  }
  if (rows.length <= limits.compact) {
    return [{ rows, index: 0, total: 1, tier: 'compact' }]
  }
  return chunk(rows, limits.compact, 'compact')
}

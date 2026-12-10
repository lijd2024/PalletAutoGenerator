export type Currency = 'CNY' | 'USD'
export type RoundingMode = 'exact' | 'ceil' | 'charm99' | 'charm90'

import type { ExportSettings } from '../types'

const EPS = 1e-9
const SYMBOL: Record<Currency, string> = { CNY: '¥', USD: '$' }

export const defaultExportSettings: ExportSettings = {
  currency: 'CNY',
  rate: 7.2,
  rounding: 'exact',
  lang: 'zh'
}

export function round2(v: number): number {
  return Math.round((v + Number.EPSILON) * 100) / 100
}

export function convertPrice(cny: number, currency: Currency, rate: number, mode: RoundingMode): number {
  if (!Number.isFinite(cny)) return NaN
  if (currency === 'CNY') return round2(cny)
  const r = rate > 0 ? rate : 1
  const usd = cny / r
  switch (mode) {
    case 'exact':
      return round2(usd)
    case 'ceil':
      return Math.ceil(usd - EPS)
    case 'charm99': {
      const fl = Math.floor(usd)
      const frac = usd - fl
      const base = frac >= 0.01 ? fl : fl - 1
      return Math.max(0, base) + 0.99
    }
    case 'charm90': {
      const fl = Math.floor(usd)
      const frac = usd - fl
      const base = frac >= 0.01 ? fl : fl - 1
      return Math.max(0, base) + 0.9
    }
  }
}

export function formatPrice(v: number, currency: Currency): string {
  if (!Number.isFinite(v)) return '—'
  const s = currency === 'CNY' ? String(round2(v)) : v.toFixed(2)
  return `${SYMBOL[currency]}${s}`
}

export function trimNum(v: number): string {
  return String(round2(v))
}

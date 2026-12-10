import type { Product, SpecRow } from '../types'
import type { Currency, RoundingMode } from './price'
import { convertPrice, formatPrice, trimNum } from './price'

export interface TableColumn {
  key: string
  label: string
}

export interface PriceContext {
  currency: Currency
  rate: number
  rounding: RoundingMode
}

export function buildColumns(minQty: number): TableColumn[] {
  const cols: TableColumn[] = [
    { key: 'model', label: 'ITEM' },
    { key: 'height', label: 'H.(CM)' }
  ]
  if (minQty > 0) {
    cols.push({ key: 'price1', label: `< ${minQty}` })
    cols.push({ key: 'price2', label: `≥ ${minQty}` })
  } else {
    cols.push({ key: 'priceAny', label: 'PRICE' })
  }
  cols.push(
    { key: 'netWeight', label: 'N.W.(KG)' },
    { key: 'qtyPerBox', label: 'QTY/BOX' },
    { key: 'boxSize', label: 'BOX SIZE' },
    { key: 'grossWeight', label: 'G.W.(KG)' }
  )
  return cols
}

export function cellValue(spec: SpecRow, key: string, ctx: PriceContext): string {
  switch (key) {
    case 'model':
      return spec.model?.trim() ? spec.model : '—'
    case 'height':
      return numOrDash(spec.height)
    case 'netWeight':
      return numOrDash(spec.netWeight)
    case 'qtyPerBox':
      return numOrDash(spec.qtyPerBox)
    case 'boxSize':
      return spec.boxSize?.trim() ? spec.boxSize : '—'
    case 'grossWeight':
      return numOrDash(spec.grossWeight)
    case 'priceAny': {
      const v = spec.price1 ?? spec.price2
      return priceOrDash(v, ctx)
    }
    case 'price1':
      return priceOrDash(spec.price1, ctx)
    case 'price2':
      return priceOrDash(spec.price2, ctx)
    default:
      return '—'
  }
}

function numOrDash(v: number | undefined): string {
  if (v == null || !Number.isFinite(v)) return '—'
  return trimNum(v)
}

function priceOrDash(v: number | undefined, ctx: PriceContext): string {
  if (v == null || !Number.isFinite(v)) return '—'
  return formatPrice(convertPrice(v, ctx.currency, ctx.rate, ctx.rounding), ctx.currency)
}

export function buildThumbs(p: Product, max = 7, includeMain = false): string[] {
  const ids: string[] = []
  const push = (id?: string) => {
    if (id && !ids.includes(id) && ids.length < max) ids.push(id)
  }
  p.colors.forEach(c => push(c.imageId))
  p.specs.forEach(s => push(s.imageId))
  const extras = includeMain ? p.images : p.images.slice(1)
  extras.forEach(i => push(i.id))
  return ids
}

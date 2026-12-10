import type { Lang, Product, SpecRow } from '../types'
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

export function buildColumns(minQty: number, lang: Lang = 'en'): TableColumn[] {
  const zh = lang === 'zh'
  const cols: TableColumn[] = [
    { key: 'model', label: zh ? '型号' : 'ITEM' },
    { key: 'height', label: zh ? '高度(cm)' : 'H.(CM)' }
  ]
  if (minQty > 0) {
    cols.push({ key: 'price1', label: zh ? `<${minQty}件` : `< ${minQty}` })
    cols.push({ key: 'price2', label: zh ? `≥${minQty}件` : `≥ ${minQty}` })
  } else {
    cols.push({ key: 'priceAny', label: zh ? '价格' : 'PRICE' })
  }
  cols.push(
    { key: 'netWeight', label: zh ? '单重(kg)' : 'N.W.(KG)' },
    { key: 'qtyPerBox', label: zh ? '装箱量' : 'QTY/BOX' },
    { key: 'boxSize', label: zh ? '箱规' : 'BOX SIZE' },
    { key: 'grossWeight', label: zh ? '毛重(kg)' : 'G.W.(KG)' }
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

export function buildThumbs(p: Product, max = 7, includeMain = false, includeColorImages = true): string[] {
  const ids: string[] = []
  const push = (id?: string) => {
    if (id && !ids.includes(id) && ids.length < max) ids.push(id)
  }
  const colorImgs = p.colors.map(c => c.imageId).filter((id): id is string => Boolean(id))
  if (includeColorImages && colorImgs.length > 0) {
    colorImgs.forEach(id => push(id))
    return ids
  }
  p.specs.forEach(s => push(s.imageId))
  const extras = includeMain ? p.images : p.images.slice(1)
  extras.forEach(i => push(i.id))
  return ids
}

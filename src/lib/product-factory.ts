import type { Product, SpecRow } from '../types'
import { parseColors } from './colors'
import { uid } from './id'

export function emptySpec(): SpecRow {
  return { id: uid(), model: '' }
}

export function blankProduct(): Product {
  return {
    id: uid(),
    itemNo: '',
    name: '',
    nameEn: '',
    series: '',
    colorsText: '',
    colors: [],
    images: [],
    specs: [emptySpec()],
    minQty: 0,
    priceNote: '裸锅出厂价',
    tradeTerms: 'EXW, FOB',
    validDays: '30 days',
    titleEn: '',
    tagline: '',
    points: [],
    theme: 'classic',
    layout: 'classic',
    updatedAt: Date.now()
  }
}

function spec(
  model: string,
  height: number,
  price1: number,
  price2: number,
  netWeight: number,
  qtyPerBox: number,
  boxSize: string,
  grossWeight: number
): SpecRow {
  return { id: uid(), model, height, price1, price2, netWeight, qtyPerBox, boxSize, grossWeight }
}

export function demoProduct(): Product {
  const colorsText = '红色/橙色/白色/灰色/黑色/宝蓝色'
  return {
    id: uid(),
    itemNo: 'DO-001',
    name: '荷兰锅 / 汤锅',
    nameEn: 'Dutch Oven',
    series: '珐琅系列',
    colorsText,
    colors: parseColors(colorsText),
    images: [],
    specs: [
      spec('20cm', 9, 61, 56, 3.1, 4, '49*27.5*27', 14.9),
      spec('22cm', 9.5, 72, 68, 3.5, 4, '49.5*30.5*27.5', 16.9),
      spec('24cm', 12, 83, 79, 4.6, 4, '56.5*33.5*33.5', 20.9),
      spec('26cm', 12, 99, 95, 5.1, 2, '36.5*33.5*31', 11.9),
      spec('28cm', 13, 127, 118, 6.7, 2, '40*36*34', 14.9)
    ],
    minQty: 100,
    priceNote: '裸锅出厂价',
    tradeTerms: 'EXW, FOB',
    validDays: '30 days',
    titleEn: 'Dutch Oven',
    tagline: 'Enameled Cast Iron Dutch Oven for Everyday Gourmet Cooking',
    points: [
      { title: 'Premium Enamel Finish', desc: 'Durable, smooth and easy to clean' },
      { title: 'Excellent Heat Retention', desc: 'Even heating for better flavor' },
      { title: 'Versatile Use', desc: 'Stovetop, oven and induction compatible' }
    ],
    theme: 'classic',
    layout: 'classic',
    updatedAt: Date.now()
  }
}

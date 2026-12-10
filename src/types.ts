import type { RoundingMode } from './lib/price'

export type ThemeId = 'classic' | 'violet' | 'forest' | 'noir' | 'azure'

export type LayoutId = 'classic' | 'gallery' | 'minimal'

export type Lang = 'zh' | 'en'

export type SlotType =
  | 'title'
  | 'subtitle'
  | 'tagline'
  | 'itemNo'
  | 'image'
  | 'images'
  | 'colors'
  | 'table'
  | 'points'
  | 'terms'
  | 'text'

export interface TemplatePlaceholder {
  id: string
  type: SlotType
  x: number
  y: number
  w: number
  h: number
  fontSize?: number
  textColor?: string
  align?: 'left' | 'center' | 'right'
  text?: string
  variantTile?: number
  colorStyle?: 'dots' | 'photos'
}

export interface CustomTemplate {
  id: string
  name: string
  backgroundId?: string
  backgroundColor?: string
  placeholders: TemplatePlaceholder[]
  createdAt: number
}

export interface ColorOption {
  name: string
  hex: string
  imageId?: string
}

export interface SpecRow {
  id: string
  model: string
  height?: number
  price1?: number
  price2?: number
  netWeight?: number
  qtyPerBox?: number
  boxSize?: string
  grossWeight?: number
  imageId?: string
}

export interface SellingPoint {
  title: string
  desc: string
}

export interface ImageAsset {
  id: string
  name: string
}

export interface Product {
  id: string
  itemNo: string
  name: string
  nameEn: string
  series: string
  colorsText: string
  colors: ColorOption[]
  images: ImageAsset[]
  specs: SpecRow[]
  minQty: number
  priceNote: string
  tradeTerms: string
  validDays: string
  titleEn: string
  tagline: string
  points: SellingPoint[]
  pointsCn: SellingPoint[]
  taglineCn: string
  colorsEnText: string
  theme: ThemeId
  layout: LayoutId
  customTemplateId?: string
  updatedAt: number
}

export type Currency = 'CNY' | 'USD'

export interface ExportSettings {
  currency: Currency
  rate: number
  rounding: RoundingMode
  lang?: Lang
}

export interface AiConfig {
  baseURL: string
  apiKey: string
  model: string
}

export type CutoutProvider = 'removebg' | 'custom'

export interface CutoutConfig {
  provider: CutoutProvider
  apiKey: string
  endpoint: string
}

export interface AppSettings {
  ai: AiConfig | null
  cutout: CutoutConfig
}

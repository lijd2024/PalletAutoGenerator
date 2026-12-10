import type { Lang, Product, SellingPoint } from '../types'
import { parseColors } from './colors'
import { generateCopyFallback } from './copy'

export function resolveLang(s: { currency?: string; lang?: Lang } | undefined): Lang {
  if (s?.lang) return s.lang
  return s?.currency === 'USD' ? 'en' : 'zh'
}

const ENAMEL_CN = {
  tagline: '珐琅工艺，受热均匀，点亮日常餐桌',
  points: [
    { title: '釉面工艺', desc: '耐用光滑，易于清洁' },
    { title: '锁热出色', desc: '受热均匀，风味更佳' },
    { title: '一锅多用', desc: '燃气、烤箱、电磁炉通用' }
  ]
}

const STEEL_CN = {
  tagline: '食品级不锈钢，耐用易打理',
  points: [
    { title: '食品级材质', desc: '安全防锈，无异味' },
    { title: '清洁方便', desc: '镜面光滑，可用洗碗机' },
    { title: '场景百搭', desc: '家用、餐厅、户外皆宜' }
  ]
}

const DEFAULT_CN = {
  tagline: '厂家直供品质，为日常美食而生',
  points: [
    { title: '品质卓越', desc: '精选材质，严格品控' },
    { title: '设计实用', desc: '以人为本的日常细节' },
    { title: '支持定制', desc: '灵活定制您的品牌需求' }
  ]
}

export function cnFallback(p: Product): { tagline: string; points: SellingPoint[] } {
  const text = `${p.series}${p.name}${p.nameEn}`
  if (/珐琅|搪瓷|enamel|cast iron/i.test(text)) return ENAMEL_CN
  if (/不锈钢|steel/i.test(text)) return STEEL_CN
  return DEFAULT_CN
}

export interface LocalizedContent {
  lang: Lang
  title: string
  subtitle: string
  tagline: string
  points: SellingPoint[]
  colorNames: string[]
}

export function localizedContent(p: Product, lang: Lang): LocalizedContent {
  const enFb = generateCopyFallback(p)
  const cnFb = cnFallback(p)

  const title =
    lang === 'en'
      ? (p.titleEn || p.nameEn || p.name || 'Product').trim() || 'Product'
      : (p.name || p.nameEn || '产品').trim() || '产品'
  const subtitle = lang === 'en' ? p.name.trim() : (p.nameEn || '').trim()
  const tagline = (lang === 'en' ? p.tagline || enFb.tagline : p.taglineCn || cnFb.tagline).trim()
  const rawPoints = (lang === 'en' ? p.points : p.pointsCn) ?? []
  const points = rawPoints.some(x => x.title || x.desc) ? rawPoints.slice(0, 3) : lang === 'en' ? enFb.points : cnFb.points
  const enColorNames = parseColors(p.colorsEnText ?? '').map(c => c.name)
  const colorNames = p.colors.map((c, i) => (lang === 'en' ? enColorNames[i] || c.name : c.name))

  return { lang, title, subtitle, tagline, points, colorNames }
}

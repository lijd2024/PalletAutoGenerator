import type { AiConfig, Product, SellingPoint } from '../types'

export interface CopyResult {
  title: string
  tagline: string
  points: SellingPoint[]
}

interface SeriesCopy {
  tagline: string
  points: SellingPoint[]
}

const SERIES_KEYWORDS: Array<[RegExp, SeriesCopy]> = [
  [
    /珐琅|搪瓷|enamel|cast iron/i,
    {
      tagline: 'Enameled Cast Iron Craft for Everyday Gourmet Cooking',
      points: [
        { title: 'Premium Enamel Finish', desc: 'Durable, smooth and easy to clean' },
        { title: 'Excellent Heat Retention', desc: 'Even heating for better flavor' },
        { title: 'Versatile Use', desc: 'Stovetop, oven and induction compatible' }
      ]
    }
  ],
  [
    /不锈钢|steel/i,
    {
      tagline: 'Food-Grade Stainless Steel, Built for Daily Professional Use',
      points: [
        { title: 'Food-Grade Material', desc: 'Safe, rust-resistant and odor-free' },
        { title: 'Easy to Clean', desc: 'Mirror-smooth surface, dishwasher safe' },
        { title: 'Multi-Scenario Use', desc: 'Home, restaurant and outdoor ready' }
      ]
    }
  ]
]

const DEFAULT_COPY: SeriesCopy = {
  tagline: 'Factory Direct Quality, Crafted for Everyday Gourmet Cooking',
  points: [
    { title: 'Premium Quality', desc: 'Selected materials, strict quality control' },
    { title: 'Practical Design', desc: 'User-oriented details for daily use' },
    { title: 'OEM / ODM Available', desc: 'Flexible customization for your brand' }
  ]
}

export function generateCopyFallback(p: Product): CopyResult {
  const hit = SERIES_KEYWORDS.find(([re]) => re.test(p.series) || re.test(p.name) || re.test(p.nameEn))
  const base = hit ? hit[1] : DEFAULT_COPY
  return {
    title: (p.nameEn || p.name || 'Product').trim(),
    tagline: base.tagline,
    points: base.points.map(x => ({ ...x }))
  }
}

const SYSTEM_PROMPT =
  'You are a senior B2B export marketing copywriter for home and kitchen products. ' +
  'The user provides Chinese product info (name, tagline, selling points). ' +
  'Translate and adapt it into professional English B2B copy. ' +
  'Reply with STRICT JSON only, no markdown: ' +
  '{"title": string (English product title, Title Case, max 30 chars), ' +
  '"tagline": string (English marketing sentence, max 95 chars), ' +
  '"points": [{"title": string (max 26 chars), "desc": string (max 65 chars)}] exactly 3 items}. ' +
  'English only, no emoji, concise and professional.'

export async function generateCopyWithLLM(p: Product, cfg: AiConfig): Promise<CopyResult> {
  const summary = {
    name: p.name,
    nameEn: p.nameEn,
    series: p.series,
    colors: p.colorsText,
    sizes: p.specs.map(s => s.model).filter(Boolean),
    priceTerms: p.priceNote,
    taglineCn: p.taglineCn,
    pointsCn: p.pointsCn
  }
  const url = cfg.baseURL.replace(/\/+$/, '') + '/chat/completions'
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.apiKey}` },
    body: JSON.stringify({
      model: cfg.model,
      temperature: 0.7,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: JSON.stringify(summary) }
      ]
    })
  })
  if (!res.ok) throw new Error(`AI 接口返回 ${res.status}，请检查配置`)
  const data = await res.json()
  const content: unknown = data?.choices?.[0]?.message?.content ?? ''
  const raw = JSON.parse(String(content)) as Partial<CopyResult>
  const fallback = generateCopyFallback(p)
  return {
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : fallback.title,
    tagline: typeof raw.tagline === 'string' && raw.tagline.trim() ? raw.tagline.trim() : fallback.tagline,
    points:
      Array.isArray(raw.points) && raw.points.length
        ? raw.points.slice(0, 3).map(x => ({ title: String(x?.title ?? ''), desc: String(x?.desc ?? '') }))
        : fallback.points
  }
}

import type { ColorOption } from '../types'
const PALETTE: Record<string, string> = {
  红: '#C93B2C',
  橙: '#E67E22',
  橘: '#E67E22',
  橙红: '#D35400',
  黄: '#E8B93C',
  金: '#C9A227',
  绿: '#2E8B57',
  深绿: '#1F6B4A',
  橄榄绿: '#7C8B4E',
  青: '#3AA6A0',
  蓝: '#2E5FA3',
  宝蓝: '#1F4FA8',
  天蓝: '#7FB2E5',
  湖蓝: '#2FA8C5',
  藏青: '#22355C',
  紫: '#7D5BA6',
  粉: '#E8A0B4',
  玫红: '#C2416F',
  酒红: '#7B2233',
  白: '#FFFFFF',
  米白: '#F5F0E6',
  奶油: '#F3E9D4',
  灰: '#9AA0A6',
  灰色: '#9AA0A6',
  银灰: '#C9CDD4',
  银: '#C9CDD4',
  黑: '#1E1E1E',
  棕: '#8B5A2B',
  咖啡: '#6F4E37',
  香槟金: '#D8B878',
  原木: '#B98A5E'
}

const FALLBACK_HEX = '#A79E93'

export function colorHex(name: string): string {
  const n = name.trim()
  if (!n) return FALLBACK_HEX
  if (PALETTE[n]) return PALETTE[n]
  const stripped = n.replace(/色$/, '')
  if (PALETTE[stripped]) return PALETTE[stripped]
  return FALLBACK_HEX
}

export function parseColors(text: string): ColorOption[] {
  return text
    .split(/[\/、,，;；|]+/)
    .map(s => s.trim())
    .filter(Boolean)
    .map(name => ({ name, hex: colorHex(name) }))
}

export function mergeColorImages(text: string, prev: ColorOption[]): ColorOption[] {
  const parsed = parseColors(text)
  const used = new Set<number>()
  const sameCount = prev.length === parsed.length
  return parsed.map((c, i) => {
    let imageId: string | undefined
    const nameIdx = prev.findIndex((p, idx) => p.name === c.name && !used.has(idx))
    if (nameIdx >= 0) {
      imageId = prev[nameIdx].imageId
      used.add(nameIdx)
    } else if (sameCount && prev[i] && !used.has(i)) {
      imageId = prev[i].imageId
      used.add(i)
    }
    return { ...c, imageId }
  })
}

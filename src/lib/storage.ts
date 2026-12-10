import type { AppSettings, CutoutConfig, Product } from '../types'
import { DEFAULT_CUTOUT_ENDPOINT } from './image'

const PRODUCTS_KEY = 'palgen.products.v1'
const SETTINGS_KEY = 'palgen.settings.v1'
const COMPANY_KEY = 'palgen.company.v1'

export function loadCompany(): string {
  try {
    return localStorage.getItem(COMPANY_KEY) ?? ''
  } catch {
    return ''
  }
}

export function saveCompany(v: string): void {
  try {
    localStorage.setItem(COMPANY_KEY, v)
  } catch {
    return
  }
}

function defaultCutout(): CutoutConfig {
  return { provider: 'custom', apiKey: '', endpoint: DEFAULT_CUTOUT_ENDPOINT }
}

export function loadProducts(): Product[] | null {
  try {
    const raw = localStorage.getItem(PRODUCTS_KEY)
    if (!raw) return null
    const list = JSON.parse(raw) as Product[]
    return Array.isArray(list) ? list : null
  } catch {
    return null
  }
}

export function saveProducts(list: Product[]): void {
  try {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(list))
  } catch {
    return
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppSettings> & { removeBgApiKey?: string }
      const cutout: CutoutConfig = parsed.cutout ?? {
        provider: parsed.removeBgApiKey ? 'removebg' : 'custom',
        apiKey: parsed.removeBgApiKey ?? '',
        endpoint: DEFAULT_CUTOUT_ENDPOINT
      }
      return { ai: parsed.ai ?? null, cutout }
    }
  } catch {
    return { ai: null, cutout: defaultCutout() }
  }
  return { ai: null, cutout: defaultCutout() }
}

export function saveSettings(s: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s))
  } catch {
    return
  }
}

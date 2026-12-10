import type { CustomTemplate, SlotType, SpecRow, TemplatePlaceholder } from '../types'

const KEY = 'palgen.customTemplates.v1'

function migrateTemplate(t: CustomTemplate): CustomTemplate {
  return {
    ...t,
    placeholders: (t.placeholders ?? []).map(ph =>
      ph.type === ('variants' as SlotType)
        ? { ...ph, type: 'colors' as SlotType, colorStyle: 'photos' as const }
        : ph
    )
  }
}

export function loadCustomTemplates(): CustomTemplate[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const list = JSON.parse(raw) as CustomTemplate[]
    return Array.isArray(list) ? list.map(migrateTemplate) : []
  } catch {
    return []
  }
}

export function saveCustomTemplates(list: CustomTemplate[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    return
  }
}

export function upsertCustomTemplate(list: CustomTemplate[], t: CustomTemplate): CustomTemplate[] {
  const idx = list.findIndex(x => x.id === t.id)
  if (idx === -1) return [...list, t]
  const copy = [...list]
  copy[idx] = t
  return copy
}

export function removeCustomTemplate(list: CustomTemplate[], id: string): CustomTemplate[] {
  return list.filter(t => t.id !== id)
}

export function findCustomTemplate(list: CustomTemplate[], id: string | undefined): CustomTemplate | undefined {
  if (!id) return undefined
  return list.find(t => t.id === id)
}

export const DEFAULT_SLOT_FONT: Partial<Record<SlotType, number>> = {
  title: 56,
  subtitle: 34,
  tagline: 22,
  itemNo: 20,
  table: 18,
  colors: 16,
  points: 18,
  terms: 20,
  text: 24
}

export interface TableFit {
  rows: SpecRow[]
  truncated: boolean
  fontSize: number
  omitted: number
}

export function fitTableRows(ph: Pick<TemplatePlaceholder, 'h' | 'fontSize'>, specs: SpecRow[]): TableFit {
  let fs = Math.max(10, Math.round(ph.fontSize ?? 18))
  const capacityAt = (f: number) => {
    const headerH = Math.round(f * 1.2 + 22)
    const rowH = Math.round(f * 1.2 + 20)
    return Math.max(1, Math.floor((ph.h - headerH) / rowH))
  }
  let cap = capacityAt(fs)
  while (specs.length > cap && fs > 10) {
    fs -= 2
    cap = capacityAt(fs)
  }
  const truncated = specs.length > cap
  return {
    rows: truncated ? specs.slice(0, cap) : specs,
    truncated,
    fontSize: fs,
    omitted: Math.max(0, specs.length - cap)
  }
}

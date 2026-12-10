import { createRoot } from 'react-dom/client'
import type { ReactElement } from 'react'
import html2canvas from 'html2canvas-pro'
import { jsPDF } from 'jspdf'
import type { CustomTemplate, ExportSettings, Product } from '../types'
import { Template } from '../components/Template'
import { CoverSheet, type CoverData } from '../components/CoverSheet'
import { CustomTemplateRenderer } from '../components/CustomTemplateRenderer'
import { paginateSpecs } from './pagination'
import { findCustomTemplate } from './customTemplates'
import { ensureImageUrl, peekImageUrl } from './imageStore'

const CANVAS_W = 1456
const CANVAS_H = 1024

interface PdfOptions {
  includeCover?: boolean
  company?: string
  title?: string
}

async function renderComponentToCanvas(element: ReactElement, scale = 2): Promise<HTMLCanvasElement> {
  const host = document.createElement('div')
  host.style.cssText = 'position:fixed;left:-10000px;top:0;z-index:-1;'
  document.body.appendChild(host)
  const root = createRoot(host)
  root.render(element)
  await new Promise(r => window.setTimeout(r, 60))
  const imgs = Array.from(host.querySelectorAll('img'))
  await Promise.all(imgs.map(img => img.decode().catch(() => undefined)))
  try {
    await (document as unknown as { fonts?: { ready: Promise<unknown> } }).fonts?.ready
  } catch {
    /* ignore */
  }
  let canvas: HTMLCanvasElement
  try {
    canvas = await html2canvas(host.firstElementChild as HTMLElement, {
      scale,
      backgroundColor: '#ffffff',
      logging: false
    })
  } finally {
    root.unmount()
    host.remove()
  }
  return canvas
}

export async function renderTemplateToCanvas(
  product: Product,
  settings: ExportSettings,
  scale = 2,
  pageIndex = 0
): Promise<HTMLCanvasElement> {
  await warmImages(product)
  return await renderComponentToCanvas(
    <Template product={product} settings={settings} resolveImage={peekImageUrl} pageIndex={pageIndex} />,
    scale
  )
}

async function warmImages(product: Product): Promise<void> {
  const ids = new Set<string>()
  product.images.forEach(i => ids.add(i.id))
  product.colors?.forEach(c => {
    if (c.imageId) ids.add(c.imageId)
  })
  product.specs?.forEach(s => {
    if (s.imageId) ids.add(s.imageId)
  })
  await Promise.all(Array.from(ids).map(id => ensureImageUrl(id)))
}

function downloadCanvas(canvas: HTMLCanvasElement, filename: string): void {
  canvas.toBlob(blob => {
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }, 'image/png')
}

function safeName(p: Product): string {
  return (p.nameEn || p.name || 'quote').replace(/[\\/:*?"<>|]/g, '-').trim() || 'quote'
}

function sheetElement(
  product: Product,
  settings: ExportSettings,
  customTemplates: CustomTemplate[],
  pageIndex: number
): ReactElement {
  const ct = findCustomTemplate(customTemplates, product.customTemplateId)
  if (ct) {
    return <CustomTemplateRenderer template={ct} product={product} settings={settings} resolveImage={peekImageUrl} />
  }
  return <Template product={product} settings={settings} resolveImage={peekImageUrl} pageIndex={pageIndex} />
}

export async function exportProductPng(
  product: Product,
  settings: ExportSettings,
  customTemplates: CustomTemplate[] = []
): Promise<void> {
  const base = safeName(product)
  const ct = findCustomTemplate(customTemplates, product.customTemplateId)
  if (ct) {
    await warmImages(product)
    if (ct.backgroundId) await ensureImageUrl(ct.backgroundId)
    const canvas = await renderComponentToCanvas(
      <CustomTemplateRenderer template={ct} product={product} settings={settings} resolveImage={peekImageUrl} />
    )
    downloadCanvas(canvas, `${base}.png`)
    return
  }
  const pages = paginateSpecs(product.specs, product.layout ?? 'classic')
  for (const pg of pages) {
    const canvas = await renderTemplateToCanvas(product, settings, 2, pg.index)
    const suffix = pages.length > 1 ? `-p${pg.index + 1}` : ''
    downloadCanvas(canvas, `${base}${suffix}.png`)
  }
}

export async function exportProductsPdf(
  products: Product[],
  settings: ExportSettings,
  onProgress?: (done: number, total: number) => void,
  opts?: PdfOptions,
  customTemplates: CustomTemplate[] = []
): Promise<void> {
  const includeCover = Boolean(opts?.includeCover)
  const pagesPerProduct = products.map(p =>
    findCustomTemplate(customTemplates, p.customTemplateId)
      ? 1
      : paginateSpecs(p.specs, p.layout ?? 'classic').length
  )
  const total = pagesPerProduct.reduce((a, b) => a + b, 0) + (includeCover ? 1 : 0)

  const doc = new jsPDF({ orientation: 'landscape', unit: 'px', format: [CANVAS_W, CANVAS_H], compress: true })
  let rendered = 0
  const emit = async (element: ReactElement) => {
    if (rendered > 0) doc.addPage([CANVAS_W, CANVAS_H], 'landscape')
    const canvas = await renderComponentToCanvas(element)
    doc.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, CANVAS_W, CANVAS_H)
    rendered++
    onProgress?.(rendered, total)
  }

  if (includeCover) {
    let nextPage = 2
    const entries = products
      .map((p, i) => {
        const entry = {
          label: p.nameEn || p.name || '未命名',
          sub: p.nameEn ? p.name : '',
          page: nextPage
        }
        nextPage += pagesPerProduct[i]
        return entry
      })
      .slice(0, 16)
    const coverData: CoverData = {
      company: opts?.company ?? '',
      title: opts?.title ?? 'PRODUCT CATALOG',
      titleCn: '产品货盘',
      date: new Date().toISOString().slice(0, 10),
      entries
    }
    await emit(<CoverSheet data={coverData} />)
  }

  for (let i = 0; i < products.length; i++) {
    const pages = paginateSpecs(products[i].specs, products[i].layout ?? 'classic')
    const useCustom = Boolean(findCustomTemplate(customTemplates, products[i].customTemplateId))
    for (const pg of useCustom ? [pages[0]] : pages) {
      await emit(sheetElement(products[i], settings, customTemplates, pg.index))
    }
  }

  const base =
    products.length === 1
      ? safeName(products[0])
      : `catalog-${new Date().toISOString().slice(0, 10)}`
  doc.save(`${base}.pdf`)
}

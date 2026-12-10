import type { CSSProperties, ReactNode } from 'react'
import type { CustomTemplate, ExportSettings, Product, TemplatePlaceholder } from '../types'
import { buildColumns, cellValue } from '../lib/table'
import { generateCopyFallback, type CopyResult } from '../lib/copy'
import { fitTableRows } from '../lib/customTemplates'

interface Props {
  template: CustomTemplate
  product: Product
  settings: ExportSettings
  resolveImage: (id: string) => string | undefined
}

function truncate(text: string, max: number): string {
  return text.length > max ? text.slice(0, max) + '…' : text
}

function Slot({
  ph,
  product,
  settings,
  resolveImage,
  fb
}: {
  ph: TemplatePlaceholder
  product: Product
  settings: ExportSettings
  resolveImage: (id: string) => string | undefined
  fb: CopyResult
}): ReactNode {
  const base: CSSProperties = {
    left: ph.x,
    top: ph.y,
    width: ph.w,
    height: ph.h,
    fontSize: ph.fontSize,
    color: ph.textColor,
    textAlign: ph.align
  }

  switch (ph.type) {
    case 'title': {
      const raw = (product.titleEn || product.nameEn || product.name || fb.title).trim() || 'Product'
      return (
        <div className="ctpl-slot ctpl-title" style={base}>
          {truncate(raw, 44)}
        </div>
      )
    }
    case 'subtitle': {
      const raw = product.name.trim()
      if (!raw) return null
      return (
        <div className="ctpl-slot ctpl-subtitle" style={base}>
          {truncate(raw, 30)}
        </div>
      )
    }
    case 'tagline': {
      const raw = (product.tagline || fb.tagline).trim()
      return (
        <div className="ctpl-slot ctpl-tagline" style={base}>
          {truncate(raw, 110)}
        </div>
      )
    }
    case 'itemNo': {
      if (!product.itemNo.trim()) return null
      return (
        <div className="ctpl-slot ctpl-itemno" style={base}>
          {truncate(`ITEM NO. ${product.itemNo.trim()}`, 40)}
        </div>
      )
    }
    case 'image': {
      const main = product.images[0]
      const url = main ? resolveImage(main.id) : undefined
      if (!url) return null
      return (
        <div className="ctpl-slot" style={base}>
          <img className="ctpl-img" src={url} alt={main?.name ?? ''} />
        </div>
      )
    }
    case 'images': {
      if (product.images.length === 0) return null
      const thumb = Math.max(40, Math.min(110, Math.floor((ph.h - 12) / 2)))
      return (
        <div className="ctpl-slot" style={base}>
          <div className="ctpl-thumbs">
            {product.images.slice(0, 8).map(img => {
              const url = resolveImage(img.id)
              return url ? (
                <img key={img.id} src={url} alt={img.name} style={{ width: thumb, height: thumb }} />
              ) : null
            })}
          </div>
        </div>
      )
    }
    case 'colors': {
      if (product.colors.length === 0) return null
      const shown = product.colors.slice(0, 20)
      const extra = product.colors.length - shown.length
      return (
        <div className="ctpl-slot" style={base}>
          <ul className="ctpl-colors" style={{ fontSize: ph.fontSize }}>
            {shown.map(c => (
              <li key={`${c.name}-${c.hex}`}>
                <i className="ctpl-dot" style={{ background: c.hex }} />
                {c.name}
              </li>
            ))}
            {extra > 0 && <li>+{extra} more</li>}
          </ul>
        </div>
      )
    }
    case 'table': {
      const specs = product.specs.length ? product.specs : [{ id: 'empty-row', model: '' }]
      const fit = fitTableRows(ph, specs)
      const cols = buildColumns(product.minQty)
      return (
        <div className="ctpl-slot" style={{ ...base, fontSize: fit.fontSize }}>
          <table className="ctpl-table">
            <thead>
              <tr>
                {cols.map(c => (
                  <th key={c.key} style={ph.textColor ? { background: ph.textColor } : undefined}>
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {fit.rows.map(spec => (
                <tr key={spec.id}>
                  {cols.map(c => (
                    <td key={c.key}>{cellValue(spec, c.key, settings)}</td>
                  ))}
                </tr>
              ))}
              {fit.truncated && (
                <tr>
                  <td colSpan={cols.length} style={{ fontStyle: 'italic', opacity: 0.7 }}>
                    …另有 {fit.omitted} 个型号，详询销售
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )
    }
    case 'points': {
      const raw = product.points.filter(p => p.title || p.desc)
      const points = raw.length ? raw.slice(0, 3) : fb.points
      const vertical = ph.h > ph.w
      return (
        <div className="ctpl-slot" style={base}>
          <div className={`ctpl-points${vertical ? ' vertical' : ''}`} style={{ fontSize: ph.fontSize }}>
            {points.map((p, i) => (
              <div className="ctpl-point" key={`${p.title}-${i}`}>
                <b>{truncate(p.title, 30)}</b>
                <i>{truncate(p.desc, 70)}</i>
              </div>
            ))}
          </div>
        </div>
      )
    }
    case 'terms': {
      const vertical = ph.h > ph.w
      return (
        <div className="ctpl-slot" style={base}>
          <div className={`ctpl-terms${vertical ? ' vertical' : ''}`} style={{ fontSize: ph.fontSize }}>
            <div className="ctpl-term">
              <span>TRADE TERMS</span>
              <b>{product.tradeTerms || '—'}</b>
            </div>
            <div className="ctpl-term">
              <span>QUOTE VALID UNTIL</span>
              <b>{product.validDays || '—'}</b>
            </div>
          </div>
        </div>
      )
    }
    case 'text': {
      if (!ph.text?.trim()) return null
      return (
        <div className="ctpl-slot ctpl-text" style={base}>
          {ph.text}
        </div>
      )
    }
    default:
      return null
  }
}

export function CustomTemplateRenderer({ template, product, settings, resolveImage }: Props) {
  const fb = generateCopyFallback(product)
  const bgUrl = template.backgroundId ? resolveImage(template.backgroundId) : undefined
  return (
    <div className="ctpl" style={{ background: template.backgroundColor || '#efe6d8' }}>
      {bgUrl && <img className="ctpl-bg" src={bgUrl} alt="" />}
      {template.placeholders.map(ph => (
        <Slot key={ph.id} ph={ph} product={product} settings={settings} resolveImage={resolveImage} fb={fb} />
      ))}
    </div>
  )
}

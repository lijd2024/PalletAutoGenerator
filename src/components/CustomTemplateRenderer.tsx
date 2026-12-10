import type { CSSProperties, ReactNode } from 'react'
import type { CustomTemplate, ExportSettings, Product, TemplatePlaceholder } from '../types'
import { buildColumns, buildThumbs, cellValue } from '../lib/table'
import { localizedContent, resolveLang } from '../lib/i18n'
import { fitTableRows } from '../lib/customTemplates'
import {
  fitColorsFont,
  fitPointsFont,
  fitSingleLine,
  fitTermsFont,
  fitWrapped
} from '../lib/fit'

interface SlotProps {
  ph: TemplatePlaceholder
  product: Product
  settings: ExportSettings
  resolveImage: (id: string) => string | undefined
}

function truncate(text: string, max: number): string {
  return text.length > max ? text.slice(0, max) + '…' : text
}

function truncateToWidth(text: string, widthPx: number, fontSize: number, maxLines: number): string {
  const perLine = Math.max(4, Math.floor(widthPx / Math.max(1, fontSize * 0.6)))
  const maxChars = perLine * maxLines
  return text.length > maxChars ? text.slice(0, maxChars - 1) + '…' : text
}

function alignStyle(align: 'left' | 'center' | 'right' | undefined): CSSProperties {
  return {
    justifyContent: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start',
    textAlign: align ?? 'left'
  }
}

function LineBox({
  align,
  children
}: {
  align: 'left' | 'center' | 'right' | undefined
  children: ReactNode
}) {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        ...alignStyle(align)
      }}
    >
      {children}
    </div>
  )
}

export function SlotContent({ ph, product, settings, resolveImage }: SlotProps): ReactNode {
  const lang = resolveLang(settings)
  const L = localizedContent(product, lang)
  const full: CSSProperties = { width: '100%', height: '100%' }
  const zh = lang === 'zh'

  switch (ph.type) {
    case 'title': {
      const rawBase = truncate(L.title, 60)
      const raw = lang === 'en' ? rawBase.toLocaleUpperCase('en-US') : rawBase
      const fit = fitSingleLine(raw, ph.w - 8, ph.fontSize ?? 56, 18)
      return (
        <LineBox align={ph.align}>
          <span
            className={fit.ellipsis ? 'ctpl-ellipsis' : 'ctpl-nowrap'}
            style={{ fontSize: fit.fontSize, color: ph.textColor, lineHeight: 1.15, fontWeight: 700, maxWidth: '100%' }}
          >
            {raw}
          </span>
        </LineBox>
      )
    }
    case 'subtitle': {
      const raw = L.subtitle
      if (!raw) return null
      const fit = fitSingleLine(raw, ph.w - 8, ph.fontSize ?? 34, 14)
      return (
        <LineBox align={ph.align}>
          <span
            className={fit.ellipsis ? 'ctpl-ellipsis' : 'ctpl-nowrap'}
            style={{ fontSize: fit.fontSize, color: ph.textColor, lineHeight: 1.25, fontWeight: 700, maxWidth: '100%' }}
          >
            {truncate(raw, 40)}
          </span>
        </LineBox>
      )
    }
    case 'tagline': {
      const raw = L.tagline
      const fit = fitWrapped(raw, ph.w - 8, ph.h - 6, 1.4, ph.fontSize ?? 22, 12)
      return (
        <LineBox align={ph.align}>
          <span
            style={{
              width: '100%',
              fontSize: fit.fontSize,
              color: ph.textColor,
              lineHeight: 1.4,
              fontStyle: 'italic',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word'
            }}
          >
            {truncate(raw, 200)}
          </span>
        </LineBox>
      )
    }
    case 'itemNo': {
      if (!product.itemNo.trim()) return null
      const raw = zh ? `编号 ${product.itemNo.trim()}` : `ITEM NO. ${product.itemNo.trim()}`
      const fit = fitSingleLine(raw, ph.w - 8, ph.fontSize ?? 20, 12)
      return (
        <LineBox align={ph.align}>
          <span
            className={fit.ellipsis ? 'ctpl-ellipsis' : 'ctpl-nowrap'}
            style={{ fontSize: fit.fontSize, color: ph.textColor, lineHeight: 1.3, letterSpacing: 2, maxWidth: '100%' }}
          >
            {truncate(raw, 50)}
          </span>
        </LineBox>
      )
    }
    case 'image': {
      const main = product.images[0]
      const url = main ? resolveImage(main.id) : undefined
      if (!url) return null
      return (
        <div style={full}>
          <img className="ctpl-img" src={url} alt={main?.name ?? ''} />
        </div>
      )
    }
    case 'images': {
      const thumbIds = buildThumbs(product, 8, false, false)
      if (thumbIds.length === 0) return null
      const thumb = Math.max(40, Math.min(110, Math.floor((ph.h - 12) / 2)))
      return (
        <div style={full}>
          <div className="ctpl-thumbs">
            {thumbIds.map(id => {
              const url = resolveImage(id)
              return url ? (
                <img key={id} src={url} alt="" style={{ width: thumb, height: thumb }} />
              ) : null
            })}
          </div>
        </div>
      )
    }
    case 'colors': {
      if (product.colors.length === 0) return null
      const shown = product.colors.slice(0, 20).map((c, i) => ({ ...c, name: L.colorNames[i] ?? c.name }))
      const extra = product.colors.length - shown.length

      if (ph.colorStyle === 'photos') {
        const count = Math.max(1, shown.length)
        const gap = 12
        const auto = Math.floor((ph.w - gap * (count - 1)) / count)
        const labelFs = Math.max(9, Math.min(ph.fontSize ?? 12, 16))
        const tile = Math.max(
          36,
          Math.min(ph.variantTile ?? 110, ph.h - labelFs - 8, auto > 0 ? auto : 110)
        )
        return (
          <div style={full}>
            <div className="ctpl-variants" style={{ gap }}>
              {shown.map(c => {
                const url = c.imageId ? resolveImage(c.imageId) : undefined
                return (
                  <div className="ctpl-variant" key={`${c.name}-${c.hex}`} style={{ width: tile }}>
                    {url ? (
                      <img src={url} alt={c.name} style={{ height: tile }} />
                    ) : (
                      <div
                        className="ctpl-variant-fallback"
                        style={{ height: tile, background: `${c.hex}26`, borderColor: c.hex }}
                      />
                    )}
                    <span style={{ fontSize: labelFs }}>{truncate(c.name, 8)}</span>
                  </div>
                )
              })}
              {extra > 0 && (
                <div className="ctpl-variant" style={{ width: Math.max(40, Math.min(110, tile)) }}>
                  <div className="ctpl-variant-fallback" style={{ height: tile, background: 'rgba(0,0,0,0.05)' }} />
                  <span style={{ fontSize: labelFs }}>+{extra}</span>
                </div>
              )}
            </div>
          </div>
        )
      }

      const fs = fitColorsFont(ph.w - 12, ph.h - 8, shown.map(c => c.name), ph.fontSize ?? 16)
      const dot = Math.max(12, Math.min(22, Math.round(fs * 0.9)))
      return (
        <div style={full}>
          <ul className="ctpl-colors" style={{ fontSize: fs }}>
            {shown.map(c => {
              const url = c.imageId ? resolveImage(c.imageId) : undefined
              return (
                <li key={`${c.name}-${c.hex}`}>
                  <i
                    className="ctpl-dot"
                    style={{ width: dot, height: dot, ...(url ? undefined : { background: c.hex }) }}
                  >
                    {url && <img src={url} alt="" />}
                  </i>
                  {c.name}
                </li>
              )
            })}
            {extra > 0 && <li>+{extra} more</li>}
          </ul>
        </div>
      )
    }
    case 'table': {
      const specs = product.specs.length ? product.specs : [{ id: 'empty-row', model: '' }]
      const fit = fitTableRows(ph, specs)
      const cols = buildColumns(product.minQty, lang)
      return (
        <div style={{ ...full, fontSize: fit.fontSize }}>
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
                    {zh ? `…另有 ${fit.omitted} 个型号，详询销售` : `…${fit.omitted} more sizes, contact sales`}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )
    }
    case 'points': {
      const points = L.points
      const vertical = ph.h > ph.w
      const fs = fitPointsFont(ph.w, ph.h, vertical, points, ph.fontSize ?? 18)
      return (
        <div style={full}>
          <div className={`ctpl-points${vertical ? ' vertical' : ''}`} style={{ fontSize: fs }}>
            {points.map((p, i) => (
              <div className="ctpl-point" key={`${p.title}-${i}`}>
                <b className="ctpl-ellipsis">{truncate(p.title, 40)}</b>
                <i>{truncateToWidth(p.desc, vertical ? ph.w : ph.w / 3, fs * 0.72, 2)}</i>
              </div>
            ))}
          </div>
        </div>
      )
    }
    case 'terms': {
      const vertical = ph.h > ph.w
      const fs = fitTermsFont(ph.w, ph.h, vertical, product.tradeTerms || '—', ph.fontSize ?? 20)
      return (
        <div style={full}>
          <div className={`ctpl-terms${vertical ? ' vertical' : ''}`} style={{ fontSize: fs }}>
            <div className="ctpl-term">
              <span>{zh ? '贸易条款' : 'TRADE TERMS'}</span>
              <b className="ctpl-ellipsis">{product.tradeTerms || '—'}</b>
            </div>
            <div className="ctpl-term">
              <span>{zh ? '报价有效期' : 'QUOTE VALID UNTIL'}</span>
              <b className="ctpl-ellipsis">{product.validDays || '—'}</b>
            </div>
          </div>
        </div>
      )
    }
    case 'text': {
      if (!ph.text?.trim()) return null
      const fit = fitWrapped(ph.text, ph.w - 8, ph.h - 6, 1.4, ph.fontSize ?? 24, 12)
      return (
        <LineBox align={ph.align}>
          <span
            style={{
              width: '100%',
              fontSize: fit.fontSize,
              color: ph.textColor,
              lineHeight: 1.4,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word'
            }}
          >
            {ph.text}
          </span>
        </LineBox>
      )
    }
    default:
      return null
  }
}

export function CustomTemplateRenderer({ template, product, settings, resolveImage }: {
  template: CustomTemplate
  product: Product
  settings: ExportSettings
  resolveImage: (id: string) => string | undefined
}) {
  const bgUrl = template.backgroundId ? resolveImage(template.backgroundId) : undefined
  return (
    <div className="ctpl" style={{ background: template.backgroundColor || '#efe6d8' }}>
      {bgUrl && <img className="ctpl-bg" src={bgUrl} alt="" />}
      {template.placeholders.map(ph => (
        <div key={ph.id} className="ctpl-slot" style={{ left: ph.x, top: ph.y, width: ph.w, height: ph.h }}>
          <SlotContent ph={ph} product={product} settings={settings} resolveImage={resolveImage} />
        </div>
      ))}
    </div>
  )
}

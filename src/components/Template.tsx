import type { ReactNode } from 'react'
import type { ExportSettings, Product, SpecRow } from '../types'
import { buildColumns, buildThumbs, cellValue } from '../lib/table'
import { localizedContent, resolveLang } from '../lib/i18n'
import { paginateSpecs } from '../lib/pagination'

interface TemplateProps {
  product: Product
  settings: ExportSettings
  resolveImage: (id: string) => string | undefined
  pageIndex?: number
}

function PointIcon({ index }: { index: number }) {
  const paths: ReactNode[] = [
    <path key="a" d="M12 3 3 8l9 5 9-5-9-5Z" />,
    <path key="b" d="M3 13l9 5 9-5" />,
    <path key="c" d="M4 12h16v2a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6v-2Z" />,
    <path key="d" d="M9 7c0-1.6 1-1.6 1-3.2M14 7c0-1.6 1-1.6 1-3.2" />,
    <path key="e" d="M12 3c2 4 5 5.4 5 9a5 5 0 0 1-10 0c0-3.6 3-5 5-9Z" />
  ]
  const groups = [[0, 1], [2, 3], [4]]
  const idx = index % 3
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {groups[idx].map(i => paths[i])}
    </svg>
  )
}

function CameraIcon() {
  return (
    <svg viewBox="0 0 24 24" width="46" height="46" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 8a2 2 0 0 1 2-2h2l1.5-2h7L17 6h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8Z" />
      <circle cx="12" cy="13" r="3.5" />
    </svg>
  )
}

function truncate(text: string, max: number): string {
  return text.length > max ? text.slice(0, max) + '…' : text
}

export function Template({ product, settings, resolveImage, pageIndex = 0 }: TemplateProps) {
  const layout = product.layout ?? 'classic'
  const lang = resolveLang(settings)
  const L = localizedContent(product, lang)
  const pages = paginateSpecs(product.specs, layout)
  const page = pages[Math.min(pageIndex, pages.length - 1)]

  const rawTitle = L.title
  const title = truncate(lang === 'en' ? rawTitle.toLocaleUpperCase('en-US') : rawTitle, 44)
  const subTitle = truncate(L.subtitle, 30)
  const tagline = truncate(L.tagline, 110)
  const points = L.points

  const shownColors = product.colors.slice(0, 16).map((c, i) => ({ ...c, name: L.colorNames[i] ?? c.name }))
  const extraColors = product.colors.length - shownColors.length

  const cols = buildColumns(product.minQty, lang).map((c, i) =>
    i === 0 && page.index > 0 ? { ...c, label: `${c.label} ${lang === 'zh' ? '(续)' : '(CONT.)'}` } : c
  )
  const rows: SpecRow[] = page.rows
  const images = product.images
  const main = images[0]
  const mainUrl = main ? resolveImage(main.id) : undefined
  const thumbIds = buildThumbs(product, 7, layout === 'minimal')

  const colorsPanel = shownColors.length > 0 && (
    <div className="tpl-colors">
                <div className="tpl-colors-label">{lang === 'zh' ? '可选颜色' : 'AVAILABLE COLORS'}</div>
      <ul className="tpl-color-list">
        {shownColors.map(c => (
          <li key={`${c.name}-${c.hex}`}>
            <i className="tpl-color-dot" style={{ background: c.hex }} />
            {c.name}
          </li>
        ))}
        {extraColors > 0 && <li className="tpl-color-more">+{extraColors} more</li>}
      </ul>
    </div>
  )
  const thumbsStrip = thumbIds.length > 0 && (
    <div className="tpl-thumbs">
      {thumbIds.map(id => {
        const url = resolveImage(id)
        return url ? <img key={id} src={url} alt="" /> : null
      })}
    </div>
  )

  return (
    <div
      className={`tpl tpl--${product.theme}${page.tier === 'compact' ? ' tpl--compact' : ''}${
        layout === 'gallery' ? ' tpl-layout-gallery' : ''
      }${layout === 'minimal' ? ' tpl-layout-minimal' : ''}`}
    >
      <div className="tpl-inner">
        <header className="tpl-header">
          <div className="tpl-titleblock">
            <h1 className="tpl-title-en">{title}</h1>
            {subTitle && <h2 className="tpl-title-cn">{subTitle}</h2>}
            {product.itemNo.trim() && (
              <div className="tpl-itemno">
                {truncate(
                  lang === 'zh' ? `编号 ${product.itemNo.trim()}` : `ITEM NO. ${product.itemNo.trim()}`,
                  40
                )}
              </div>
            )}
            <div className="tpl-goldbar" />
            <p className="tpl-tagline">{tagline}</p>
          </div>
          <div className="tpl-terms">
            <div className="tpl-term">
              <span>{lang === 'zh' ? '贸易条款' : 'TRADE TERMS'}</span>
              <b>{product.tradeTerms || '—'}</b>
            </div>
            <div className="tpl-term">
              <span>{lang === 'zh' ? '报价有效期' : 'QUOTE VALID UNTIL'}</span>
              <b>{product.validDays || '—'}</b>
            </div>
            {page.total > 1 && (
              <div className="tpl-term">
                <span>{lang === 'zh' ? '页码' : 'PAGE'}</span>
                <b>
                  {page.index + 1} / {page.total}
                </b>
              </div>
            )}
          </div>
        </header>

        {layout === 'minimal' ? (
          (colorsPanel || thumbsStrip) && (
            <section className="tpl-minimal">
              <div className="tpl-minimal-strip">
                {colorsPanel}
                {thumbsStrip}
              </div>
            </section>
          )
        ) : (
          <section className="tpl-body">
            <div className="tpl-left">
              {colorsPanel}
              {thumbIds.length > 0 && (
                <div className="tpl-thumbs">
                  {thumbIds.map(id => {
                    const url = resolveImage(id)
                    return url ? <img key={id} src={url} alt="" /> : null
                  })}
                </div>
              )}
            </div>
            <div className="tpl-right">
              <div className="tpl-mainimg">
                {mainUrl ? (
                  <img src={mainUrl} alt={main?.name ?? ''} />
                ) : (
                  <div className="tpl-img-placeholder">
                    <CameraIcon />
                    <span>暂无产品图片</span>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        <section className="tpl-points">
          {points.map((p, idx) => (
            <div className="tpl-point" key={`${p.title}-${idx}`}>
              <span className="tpl-point-icon">
                <PointIcon index={idx} />
              </span>
              <div>
                <b>{truncate(p.title, 30)}</b>
                <i>{truncate(p.desc, 70)}</i>
              </div>
            </div>
          ))}
        </section>

        <div className="tpl-tablewrap">
          <table className="tpl-table">
            <thead>
              <tr>
                {cols.map(c => (
                  <th key={c.key}>{c.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(spec => (
                <tr key={spec.id}>
                  {cols.map(c => (
                    <td key={c.key}>{cellValue(spec, c.key, settings)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {product.priceNote.trim() && (
          <div className="tpl-price-note">
            {truncate(
              lang === 'zh' ? `价格口径 · ${product.priceNote.trim()}` : `PRICE TERMS · ${product.priceNote.trim()}`,
              60
            )}
          </div>
        )}
      </div>
    </div>
  )
}

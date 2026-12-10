import { useMemo, useState } from 'react'
import type { Product } from '../types'

interface Props {
  products: Product[]
  resolveImage: (id: string) => string | undefined
  onEdit: (id: string) => void
  onCreate: () => void
  onDelete: (id: string) => void
  onExportCatalog: () => void
  onOpenSettings: () => void
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  )
}

export function ProductList({ products, resolveImage, onEdit, onCreate, onDelete, onExportCatalog, onOpenSettings }: Props) {
  const [q, setQ] = useState('')
  const [series, setSeries] = useState('全部')

  const seriesList = useMemo(
    () => ['全部', ...Array.from(new Set(products.map(p => p.series).filter(Boolean)))],
    [products]
  )

  const filtered = products.filter(p => {
    if (series !== '全部' && p.series !== series) return false
    const kw = q.trim().toLowerCase()
    if (!kw) return true
    return [p.itemNo, p.name, p.nameEn, ...p.specs.map(s => s.model)].some(v => (v ?? '').toLowerCase().includes(kw))
  })

  return (
    <div className="container">
      <div className="page-head">
        <div>
          <h1>货盘管理</h1>
          <p>管理你的产品货盘，一键生成可发给客户的产品报价图，支持导出 PDF / 图片（可自填汇率生成美金版本）。</p>
        </div>
        <div className="page-head-actions">
          <button className="btn" onClick={onExportCatalog}>
            导出整本 PDF
          </button>
          <button className="btn" onClick={onOpenSettings}>
            服务设置
          </button>
          <button className="btn btn-primary" onClick={onCreate}>
            ＋ 新建货盘
          </button>
        </div>
      </div>

      <div className="toolbar">
        <div className="search">
          <SearchIcon />
          <input placeholder="搜索型号 / 编号 / 品名" value={q} onChange={e => setQ(e.target.value)} />
        </div>
        {seriesList.map(s => (
          <button key={s} className={`chip${series === s ? ' active' : ''}`} onClick={() => setSeries(s)}>
            {s}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="empty">暂无产品，点击右上角"新建货盘"开始。</div>
      ) : (
        <div className="card-grid">
          {filtered.map(p => {
            const main = p.images[0]
            const url = main ? resolveImage(main.id) : undefined
            const firstSpec = p.specs.find(s => s.model)
            return (
              <div className="product-card" key={p.id} onClick={() => onEdit(p.id)}>
                <div className="product-cover">{url ? <img src={url} alt={p.name} /> : <span>暂无图片</span>}</div>
                <div className="product-meta">
                  <div className="product-name">
                    {p.name || '未命名产品'}
                    {p.series && <span className="tag">{p.series}</span>}
                  </div>
                  <div className="product-sub">
                    {firstSpec?.model ?? '—'}
                    {p.nameEn ? ` · ${p.nameEn}` : ''}
                  </div>
                </div>
                <button
                  className="product-del"
                  title="删除"
                  onClick={e => {
                    e.stopPropagation()
                    if (window.confirm(`确定删除「${p.name || '未命名产品'}」？`)) onDelete(p.id)
                  }}
                >
                  ✕
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

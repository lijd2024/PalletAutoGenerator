import { useState } from 'react'
import type { CustomTemplate, ExportSettings, Product } from '../types'
import type { Currency, RoundingMode } from '../lib/price'
import { convertPrice, formatPrice } from '../lib/price'
import { exportProductPng, exportProductsPdf } from '../lib/exporters'
import { loadCompany, saveCompany } from '../lib/storage'
import { Modal } from './Modal'
import { PreviewPane } from './PreviewPane'

interface Props {
  products: Product[]
  customTemplates: CustomTemplate[]
  resolveImage: (id: string) => string | undefined
  onClose: () => void
}

export function ExportDialog({ products, customTemplates, resolveImage, onClose }: Props) {
  const [currency, setCurrency] = useState<Currency>('CNY')
  const [rate, setRate] = useState('7.20')
  const [rounding, setRounding] = useState<RoundingMode>('exact')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [company, setCompany] = useState(loadCompany())
  const [catalogTitle, setCatalogTitle] = useState('PRODUCT CATALOG')
  const [includeCover, setIncludeCover] = useState(true)
  const isCatalog = products.length > 1

  const rateNum = parseFloat(rate) > 0 ? parseFloat(rate) : 0
  const settings: ExportSettings = { currency, rate: rateNum, rounding, lang: currency === 'USD' ? 'en' : 'zh' }
  const sample = products[0]?.specs.find(s => s.price1 != null)?.price1
  const previewPrice =
    sample != null ? formatPrice(convertPrice(sample, currency, rateNum, rounding), currency) : '—'

  const run = async (kind: 'png' | 'pdf') => {
    setBusy(kind === 'png' ? '正在导出 PNG…' : '正在生成 PDF…')
    setError('')
    try {
      if (kind === 'png') {
        await exportProductPng(products[0], settings, customTemplates)
      } else {
        if (isCatalog) saveCompany(company)
        await exportProductsPdf(
          products,
          settings,
          (done, total) => setBusy(`正在生成 PDF… ${done}/${total}`),
          { includeCover: isCatalog && includeCover, company, title: catalogTitle },
          customTemplates
        )
      }
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy('')
    }
  }

  return (
    <Modal title={products.length > 1 ? '导出整本货盘 PDF' : '导出报价图'} onClose={busy ? () => undefined : onClose}>
      <div className="form-grid">
        <div className="field">
          <span>币种</span>
          <div className="radio-row">
            <label>
              <input type="radio" checked={currency === 'CNY'} onChange={() => setCurrency('CNY')} /> 人民币 ¥
            </label>
            <label>
              <input type="radio" checked={currency === 'USD'} onChange={() => setCurrency('USD')} /> 美金 $
            </label>
          </div>
        </div>
        <label className="field">
          <span>汇率（1 USD = ? CNY）</span>
          <input value={rate} inputMode="decimal" disabled={currency === 'CNY'} onChange={e => setRate(e.target.value)} />
        </label>
        <label className="field field-full">
          <span>美金取整规则</span>
          <select value={rounding} disabled={currency === 'CNY'} onChange={e => setRounding(e.target.value as RoundingMode)}>
            <option value="exact">原值（保留两位小数）</option>
            <option value="ceil">进位取整（如 9）</option>
            <option value="charm99">尾数 .99（如 8.99）</option>
            <option value="charm90">尾数 .90（如 8.90）</option>
          </select>
        </label>
      </div>
      <div className="export-preview">
        换算预览：示例价 {sample != null ? `¥${sample}` : '—'} → {previewPrice}
        {currency === 'CNY'
          ? '（当前为人民币 · 中文版）'
          : `（按 1 USD = ${rateNum || '—'} CNY 换算 · 英文版）`}
      </div>
      <div className="export-previewpane">
        <PreviewPane
          product={products[0]}
          settings={settings}
          resolveImage={resolveImage}
          customTemplate={customTemplates.find(t => t.id === products[0]?.customTemplateId)}
        />
      </div>
      {isCatalog && (
        <div className="form-grid" style={{ marginTop: 12 }}>
          <label className="field">
            <span>封面公司名</span>
            <input value={company} onChange={e => setCompany(e.target.value)} placeholder="如 ABC Trading Co., Ltd" />
          </label>
          <label className="field">
            <span>封面标题</span>
            <input value={catalogTitle} onChange={e => setCatalogTitle(e.target.value)} />
          </label>
          <div className="field field-full">
            <div className="radio-row">
              <label>
                <input type="checkbox" checked={includeCover} onChange={e => setIncludeCover(e.target.checked)} /> 包含封面页（含目录）
              </label>
            </div>
          </div>
        </div>
      )}
      {error && <div className="export-error">{error}</div>}
      <div className="modal-actions">
        <button className="btn" disabled={Boolean(busy)} onClick={onClose}>
          取消
        </button>
        {products.length === 1 && (
          <button className="btn" disabled={Boolean(busy)} onClick={() => run('png')}>
            导出 PNG
          </button>
        )}
        <button className="btn btn-primary" disabled={Boolean(busy)} onClick={() => run('pdf')}>
          {busy || '导出 PDF'}
        </button>
      </div>
    </Modal>
  )
}

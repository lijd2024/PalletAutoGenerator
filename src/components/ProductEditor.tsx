import { useRef, useState } from 'react'
import type { AppSettings, CustomTemplate, ImageAsset, Product, SlotType } from '../types'
import { PreviewPane } from './PreviewPane'
import { ImageUploader } from './ImageUploader'
import { SpecTableEditor } from './SpecTableEditor'
import { ExportDialog } from './ExportDialog'
import { mergeColorImages } from '../lib/colors'
import { generateCopyFallback, generateCopyWithLLM } from '../lib/copy'
import { fileToImageAsset, isCutoutReady, removeBackground } from '../lib/image'
import { deleteImageBlob, ensureImageUrl, getImageBlob, putImageBlob, revokeImageUrl } from '../lib/imageStore'
import { defaultExportSettings } from '../lib/price'
import { paginateSpecs } from '../lib/pagination'

interface Props {
  product: Product
  settings: AppSettings
  seriesOptions: string[]
  customTemplates: CustomTemplate[]
  resolveImage: (id: string) => string | undefined
  onUpdate: (p: Product) => void
  onBack: () => void
  onOpenDesigner: () => void
}

const THEMES: Array<{ id: Product['theme']; label: string }> = [
  { id: 'classic', label: '经典棕' },
  { id: 'violet', label: '雅致紫' },
  { id: 'forest', label: '森林绿' },
  { id: 'noir', label: '深邃黑金' },
  { id: 'azure', label: '清爽蓝白' }
]

interface VariantItem {
  key: string
  label: string
  imageId?: string
}

function VariantTiles({
  items,
  resolveImage,
  onUpload,
  onClear
}: {
  items: VariantItem[]
  resolveImage: (id: string) => string | undefined
  onUpload: (key: string, file: File) => void
  onClear: (key: string) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const activeKey = useRef('')

  if (items.length === 0) return null

  return (
    <div className="variant-tiles">
      {items.map(it => (
        <div className="variant-tile" key={it.key}>
          {it.imageId && resolveImage(it.imageId) ? (
            <img src={resolveImage(it.imageId)} alt={it.label} />
          ) : (
            <div className="ph" />
          )}
          <span className="v-label">{it.label}</span>
          <div className="v-ops">
            <button
              onClick={() => {
                activeKey.current = it.key
                inputRef.current?.click()
              }}
            >
              上传
            </button>
            {it.imageId && <button onClick={() => onClear(it.key)}>清除</button>}
          </div>
        </div>
      ))}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={e => {
          const f = e.target.files?.[0]
          if (f) onUpload(activeKey.current, f)
          e.target.value = ''
        }}
      />
    </div>
  )
}

const LAYOUTS: Array<{ id: Product['layout']; label: string }> = [
  { id: 'classic', label: '经典版式（图右）' },
  { id: 'gallery', label: '图左版式' },
  { id: 'minimal', label: '极简版式（无大图）' }
]

const FIELD_SLOT_MAP: Array<{ label: string; slot: SlotType }> = [
  { label: '主标题', slot: 'title' },
  { label: '副标题', slot: 'subtitle' },
  { label: '副文案', slot: 'tagline' },
  { label: '编号', slot: 'itemNo' },
  { label: '主图', slot: 'image' },
  { label: '缩略图组', slot: 'images' },
  { label: '色卡/颜色变体', slot: 'colors' },
  { label: '报价表', slot: 'table' },
  { label: '卖点组', slot: 'points' },
  { label: '贸易条款', slot: 'terms' }
]

const ALL_SLOTS: SlotType[] = FIELD_SLOT_MAP.map(f => f.slot)

function numOrZero(raw: string): number {
  const n = Number(raw.trim())
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0
}

export function ProductEditor({
  product,
  settings,
  seriesOptions,
  customTemplates,
  resolveImage,
  onUpdate,
  onBack,
  onOpenDesigner
}: Props) {
  const [exportOpen, setExportOpen] = useState(false)
  const [aiBusy, setAiBusy] = useState(false)
  const [cutoutBusy, setCutoutBusy] = useState('')
  const [previewPage, setPreviewPage] = useState(0)
  const [previewLang, setPreviewLang] = useState<'zh' | 'en'>('zh')
  const [, setTick] = useState(0)
  const previewPages = paginateSpecs(product.specs)
  const pageIdx = Math.min(previewPage, previewPages.length - 1)

  const set = (patch: Partial<Product>) => onUpdate({ ...product, ...patch })

  const onAddFiles = async (files: File[]) => {
    const assets: ImageAsset[] = []
    for (const f of files) {
      const asset = await fileToImageAsset(f)
      await putImageBlob(asset.id, asset.blob)
      await ensureImageUrl(asset.id)
      assets.push({ id: asset.id, name: asset.name })
    }
    set({ images: [...product.images, ...assets] })
  }

  const onRemoveImage = (id: string) => {
    void deleteImageBlob(id)
    revokeImageUrl(id)
    set({ images: product.images.filter(i => i.id !== id) })
  }

  const onMakeMain = (id: string) => {
    const target = product.images.find(i => i.id === id)
    if (!target) return
    set({ images: [target, ...product.images.filter(i => i.id !== id)] })
  }

  const onCutout = async (id: string) => {
    if (!isCutoutReady(settings.cutout) || cutoutBusy) return
    setCutoutBusy(id)
    try {
      const blob = await getImageBlob(id)
      if (!blob) return
      const out = await removeBackground(blob, settings.cutout)
      await putImageBlob(id, out)
      revokeImageUrl(id)
      await ensureImageUrl(id)
      setTick(t => t + 1)
    } catch (e) {
      window.alert(e instanceof Error ? e.message : '抠图失败，请稍后重试')
    } finally {
      setCutoutBusy('')
    }
  }

  const onGenerateCopy = async () => {
    setAiBusy(true)
    try {
      const result = settings.ai ? await generateCopyWithLLM(product, settings.ai) : generateCopyFallback(product)
      set({ titleEn: result.title, tagline: result.tagline, points: result.points })
    } catch (e) {
      window.alert(e instanceof Error ? e.message : 'AI 文案生成失败')
    } finally {
      setAiBusy(false)
    }
  }

  const onVariantUpload = async (key: string, file: File) => {
    const asset = await fileToImageAsset(file)
    await putImageBlob(asset.id, asset.blob)
    await ensureImageUrl(asset.id)
    setTick(t => t + 1)
    if (key.startsWith('c:')) {
      const name = key.slice(2)
      set({ colors: product.colors.map(c => (c.name === name ? { ...c, imageId: asset.id } : c)) })
    } else if (key.startsWith('s:')) {
      const sid = key.slice(2)
      set({ specs: product.specs.map(s => (s.id === sid ? { ...s, imageId: asset.id } : s)) })
    }
  }

  const onVariantClear = (key: string) => {
    if (key.startsWith('c:')) {
      const name = key.slice(2)
      set({ colors: product.colors.map(c => (c.name === name ? { ...c, imageId: undefined } : c)) })
    } else if (key.startsWith('s:')) {
      const sid = key.slice(2)
      set({ specs: product.specs.map(s => (s.id === sid ? { ...s, imageId: undefined } : s)) })
    }
  }

  const pointSlots = [0, 1, 2].map(i => product.points?.[i] ?? { title: '', desc: '' })
  const cnPointSlots = [0, 1, 2].map(i => product.pointsCn?.[i] ?? { title: '', desc: '' })
  const activeCustom = customTemplates.find(t => t.id === product.customTemplateId)
  const usedSlots: Set<SlotType> = activeCustom
    ? new Set(activeCustom.placeholders.map(p => p.type))
    : new Set<SlotType>(ALL_SLOTS)

  const badge = (slots: SlotType[]) =>
    activeCustom && !slots.some(s => usedSlots.has(s)) ? (
      <span className="badge-unused">当前模板未使用</span>
    ) : null

  const hasSlot = (s: SlotType) => usedSlots.has(s)
  const setPoint = (i: number, patch: Partial<{ title: string; desc: string }>) => {
    const arr = [0, 1, 2].map(j => product.points?.[j] ?? { title: '', desc: '' })
    arr[i] = { ...arr[i], ...patch }
    set({ points: arr })
  }
  const setPointCn = (i: number, patch: Partial<{ title: string; desc: string }>) => {
    const arr = [0, 1, 2].map(j => product.pointsCn?.[j] ?? { title: '', desc: '' })
    arr[i] = { ...arr[i], ...patch }
    set({ pointsCn: arr })
  }

  return (
    <div className="container editor">
      <div className="editor-form">
        <section className="panel">
          <div className="panel-head">
            <h3>基本信息</h3>
          </div>
          <div className="form-grid">
            <label className="field">
              <span>编号</span>
              <input value={product.itemNo} onChange={e => set({ itemNo: e.target.value })} placeholder="如 DO-001" />
            </label>
            <label className="field">
              <span>系列分类</span>
              <input
                list="series-options"
                value={product.series}
                onChange={e => set({ series: e.target.value })}
                placeholder="如 珐琅系列"
              />
              <datalist id="series-options">
                {seriesOptions.map(s => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </label>
            <label className="field">
              <span>产品名称（中文）*</span>
              <input value={product.name} onChange={e => set({ name: e.target.value })} placeholder="如 荷兰锅" />
            </label>
            <label className="field">
              <span>产品名称（英文）</span>
              <input value={product.nameEn} onChange={e => set({ nameEn: e.target.value })} placeholder="如 Dutch Oven" />
            </label>
            {activeCustom && hasSlot('subtitle') && (
              <p className="hint field-full" style={{ margin: 0 }}>
                当前模板使用「副标题」占位：中文版显示英文名，英文版显示中文名。
              </p>
            )}
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h3>颜色</h3>
            <div className="right">{badge(['colors'])}</div>
          </div>
          <label className="field">
            <span>颜色（用 / 、| 分隔）</span>
            <input
              value={product.colorsText}
              onChange={e => set({ colorsText: e.target.value, colors: mergeColorImages(e.target.value, product.colors) })}
              placeholder="如 红色/白色/宝蓝色"
            />
          </label>
          {hasSlot('colors') && (
            <label className="field">
              <span>颜色英文名（用 / 分隔，顺序与中文一致；英文版货盘显示）</span>
              <input
                value={product.colorsEnText ?? ''}
                onChange={e => set({ colorsEnText: e.target.value })}
                placeholder="如 red/white/blue"
              />
            </label>
          )}
          {product.colors.length > 0 && (
            <div className="color-chips">
              {product.colors.map(c => (
                <span className="color-chip" key={`${c.name}-${c.hex}`}>
                  <i style={{ background: c.hex }} />
                  {c.name}
                </span>
              ))}
            </div>
          )}
          {product.colors.length > 0 && (
            <>
              <p className="variant-title">颜色实拍图（可选，展示在模板缩略图区）</p>
              <VariantTiles
                items={product.colors.map(c => ({ key: `c:${c.name}`, label: c.name, imageId: c.imageId }))}
                resolveImage={resolveImage}
                onUpload={(k, f) => void onVariantUpload(k, f)}
                onClear={onVariantClear}
              />
            </>
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h3>产品图片</h3>
            <div className="right">
              <span className="hint">共 {product.images.length} 张{cutoutBusy ? ' · 抠图中…' : ''}</span>
              {badge(['image', 'images', 'colors'])}
            </div>
          </div>
          <ImageUploader
            images={product.images}
            resolveImage={resolveImage}
            canCutout={isCutoutReady(settings.cutout) && !cutoutBusy}
            onAdd={onAddFiles}
            onRemove={onRemoveImage}
            onMakeMain={onMakeMain}
            onCutout={onCutout}
          />
        </section>

        <section className="panel">
          <div className="panel-head">
            <h3>规格型号</h3>
            <div className="right">
              <span className="hint">共 {product.specs.length} 个型号</span>
              {badge(['table'])}
            </div>
          </div>
          <SpecTableEditor specs={product.specs} onChange={rows => set({ specs: rows })} />
          {product.specs.some(s => s.model) && (
            <>
              <p className="variant-title">型号实拍图（可选，展示在模板缩略图区）</p>
              <VariantTiles
                items={product.specs
                  .filter(s => s.model)
                  .map(s => ({ key: `s:${s.id}`, label: s.model, imageId: s.imageId }))}
                resolveImage={resolveImage}
                onUpload={(k, f) => void onVariantUpload(k, f)}
                onClear={onVariantClear}
              />
            </>
          )}
          <p className="hint">各型号价格在规格表内设置；分界数量以下为单价1，以上为单价2。</p>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h3>报价信息</h3>
            <div className="right">{badge(['terms'])}</div>
          </div>
          <div className="form-grid">
            <label className="field">
              <span>分界数量</span>
              <input
                inputMode="numeric"
                value={product.minQty || ''}
                onChange={e => set({ minQty: numOrZero(e.target.value) })}
                placeholder="0 表示不分区"
              />
            </label>
            <label className="field">
              <span>价格口径</span>
              <input value={product.priceNote} onChange={e => set({ priceNote: e.target.value })} />
            </label>
            <label className="field">
              <span>贸易条款</span>
              <input value={product.tradeTerms} onChange={e => set({ tradeTerms: e.target.value })} placeholder="EXW, FOB" />
            </label>
            <label className="field">
              <span>报价有效期</span>
              <input value={product.validDays} onChange={e => set({ validDays: e.target.value })} placeholder="30 days" />
            </label>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h3>文案与模板</h3>
            <div className="right">
              {badge(['title', 'subtitle', 'tagline', 'points'])}
              {(hasSlot('points') || hasSlot('tagline') || hasSlot('title')) && (
                <button className="btn btn-sm" disabled={aiBusy} onClick={onGenerateCopy}>
                  {aiBusy ? '生成中…' : settings.ai ? 'AI 生成英文版' : 'AI 生成英文版（规则引擎）'}
                </button>
              )}
            </div>
          </div>
          {activeCustom && (
            <div className="slot-chips">
              {FIELD_SLOT_MAP.map(f => (
                <span key={f.slot} className={`slot-chip${usedSlots.has(f.slot) ? ' used' : ' unused'}`}>
                  {usedSlots.has(f.slot) ? `✓ ${f.label}` : `${f.label}（未使用）`}
                </span>
              ))}
            </div>
          )}
          {hasSlot('title') && (
            <label className="field field-full">
              <span>主标题（英文大字；中文版标题即「产品名称（中文）」）</span>
              <input value={product.titleEn} onChange={e => set({ titleEn: e.target.value })} placeholder="如 Dutch Oven" />
            </label>
          )}
          {hasSlot('tagline') && (
            <>
              <label className="field">
                <span>副文案（中文一句话）</span>
                <input
                  value={product.taglineCn ?? ''}
                  onChange={e => set({ taglineCn: e.target.value })}
                  placeholder="如 珐琅铸铁锅，为日常美食烹饪而生"
                />
              </label>
              <label className="field">
                <span>副文案（英文一句话）</span>
                <input value={product.tagline} onChange={e => set({ tagline: e.target.value })} />
              </label>
            </>
          )}
          {hasSlot('points') && (
            <div className="copy-grid" style={{ marginTop: 12 }}>
              <div>
                <p className="variant-title">中文卖点</p>
                {[0, 1, 2].map(i => (
                  <div className="point-row" key={`cn-${i}`}>
                    <input
                      value={cnPointSlots[i].title}
                      placeholder={`卖点${i + 1}标题`}
                      onChange={e => setPointCn(i, { title: e.target.value })}
                    />
                    <input
                      value={cnPointSlots[i].desc}
                      placeholder={`卖点${i + 1}描述`}
                      onChange={e => setPointCn(i, { desc: e.target.value })}
                    />
                  </div>
                ))}
              </div>
              <div>
                <p className="variant-title">English 卖点</p>
                {[0, 1, 2].map(i => (
                  <div className="point-row" key={`en-${i}`}>
                    <input
                      value={pointSlots[i].title}
                      placeholder={`Point ${i + 1} title`}
                      onChange={e => setPoint(i, { title: e.target.value })}
                    />
                    <input
                      value={pointSlots[i].desc}
                      placeholder={`Point ${i + 1} desc`}
                      onChange={e => setPoint(i, { desc: e.target.value })}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
          <label className="field" style={{ marginTop: 12 }}>
            <span>自定义模板</span>
            <select
              value={product.customTemplateId ?? ''}
              onChange={e => set({ customTemplateId: e.target.value || undefined })}
            >
              <option value="">不使用（内置主题/版式）</option>
              {customTemplates.map(t => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          {activeCustom ? (
            <p className="hint">
              已使用自定义模板「{activeCustom.name}」，下方内置主题/版式停用。
              <button className="btn btn-sm" style={{ marginLeft: 6 }} onClick={onOpenDesigner}>
                去设计器编辑
              </button>
            </p>
          ) : (
            <>
              <label className="field" style={{ marginTop: 12 }}>
                <span>模板风格</span>
                <select value={product.theme} onChange={e => set({ theme: e.target.value as Product['theme'] })}>
                  {THEMES.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field" style={{ marginTop: 12 }}>
                <span>版式布局</span>
                <select
                  value={product.layout ?? 'classic'}
                  onChange={e => set({ layout: e.target.value as Product['layout'] })}
                >
                  {LAYOUTS.map(l => (
                    <option key={l.id} value={l.id}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
          {hasSlot('points') && !settings.ai && (
            <p className="hint">未配置 LLM 时使用内置规则生成英文文案；可在列表页"服务设置"中配置 API Key。</p>
          )}
        </section>
      </div>

      <aside className="editor-preview">
        <div className="preview-label">
          实时预览
          <span className="lang-toggle">
            <button className={previewLang === 'zh' ? 'active' : ''} onClick={() => setPreviewLang('zh')}>
              中文版
            </button>
            <button className={previewLang === 'en' ? 'active' : ''} onClick={() => setPreviewLang('en')}>
              英文版
            </button>
          </span>
          {previewPages.length > 1 && !activeCustom && (
            <span className="pager">
              <button disabled={pageIdx === 0} onClick={() => setPreviewPage(pageIdx - 1)}>
                ‹
              </button>
              <b>
                {pageIdx + 1} / {previewPages.length}
              </b>
              <button disabled={pageIdx >= previewPages.length - 1} onClick={() => setPreviewPage(pageIdx + 1)}>
                ›
              </button>
            </span>
          )}
        </div>
        <PreviewPane
          product={product}
          settings={{ ...defaultExportSettings, lang: previewLang }}
          resolveImage={resolveImage}
          pageIndex={pageIdx}
          customTemplate={activeCustom}
        />
        <div className="preview-footer">
          <button className="btn" onClick={onBack}>
            返回列表
          </button>
          <button className="btn btn-primary" onClick={() => setExportOpen(true)}>
            导出图片 / PDF
          </button>
        </div>
      </aside>

      {exportOpen && (
        <ExportDialog
          products={[product]}
          customTemplates={customTemplates}
          resolveImage={resolveImage}
          onClose={() => setExportOpen(false)}
        />
      )}
    </div>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import type { CustomTemplate, SlotType, TemplatePlaceholder } from '../types'
import { uid } from '../lib/id'
import { DEFAULT_SLOT_FONT, removeCustomTemplate, upsertCustomTemplate } from '../lib/customTemplates'
import { fileToImageAsset } from '../lib/image'
import { ensureImageUrl, putImageBlob, revokeImageUrl } from '../lib/imageStore'
import { demoProduct } from '../lib/product-factory'
import { defaultExportSettings } from '../lib/price'
import { CustomTemplateRenderer, SlotContent } from './CustomTemplateRenderer'
import { NumField } from './NumField'

const CANVAS_W = 1456
const CANVAS_H = 1024
const MIN_SIZE = 24

const SLOT_LABELS: Record<SlotType, string> = {
  title: '主标题(EN)',
  subtitle: '副标题(CN)',
  tagline: '副文案',
  itemNo: '编号',
  image: '主图',
  images: '缩略图组',
  colors: '色卡/颜色变体',
  table: '规格报价表',
  points: '卖点组',
  terms: '贸易条款',
  text: '静态文字'
}

const TEXT_TYPES: SlotType[] = ['title', 'subtitle', 'tagline', 'itemNo', 'text']

interface Props {
  templates: CustomTemplate[]
  resolveImage: (id: string) => string | undefined
  onChange: (list: CustomTemplate[]) => void
  onBack: () => void
}

interface DragState {
  mode: 'draw' | 'move' | 'resize'
  id?: string
  startX: number
  startY: number
  origX: number
  origY: number
  origW: number
  origH: number
}

function newTemplate(index: number): CustomTemplate {
  return {
    id: uid(),
    name: `自定义模板 ${index}`,
    backgroundId: undefined,
    backgroundColor: '#efe6d8',
    placeholders: [],
    createdAt: Date.now()
  }
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v))
}

export function TemplateDesigner({ templates, resolveImage, onChange, onBack }: Props) {
  const [draft, setDraft] = useState<CustomTemplate>(() =>
    templates[0] ? (JSON.parse(JSON.stringify(templates[0])) as CustomTemplate) : newTemplate(1)
  )
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [drag, setDrag] = useState<DragState | null>(null)
  const [ghost, setGhost] = useState<{ x: number; y: number; w: number; h: number } | null>(null)
  const [previewMode, setPreviewMode] = useState(false)
  const [showGhost, setShowGhost] = useState(true)
  const [savedFlash, setSavedFlash] = useState(false)
  const demoProductData = useMemo(() => demoProduct(), [])
  const canvasRef = useRef<HTMLDivElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.4)
  const bgInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const update = () => {
      const w = el.clientWidth - 28
      if (w > 0) setScale(w / CANVAS_W)
    }
    update()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const toCanvas = (clientX: number, clientY: number) => {
    const rect = canvasRef.current!.getBoundingClientRect()
    return { x: (clientX - rect.left) / scale, y: (clientY - rect.top) / scale }
  }

  const onCanvasPointerDown = (e: React.PointerEvent) => {
    if (previewMode) return
    const p = toCanvas(e.clientX, e.clientY)
    setSelectedId(null)
    setDrag({ mode: 'draw', startX: p.x, startY: p.y, origX: 0, origY: 0, origW: 0, origH: 0 })
    setGhost({ x: p.x, y: p.y, w: 0, h: 0 })
    ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
  }

  const startMove = (e: React.PointerEvent, ph: TemplatePlaceholder) => {
    if (previewMode) return
    e.stopPropagation()
    const p = toCanvas(e.clientX, e.clientY)
    setSelectedId(ph.id)
    setDrag({ mode: 'move', id: ph.id, startX: p.x, startY: p.y, origX: ph.x, origY: ph.y, origW: ph.w, origH: ph.h })
    ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
  }

  const startResize = (e: React.PointerEvent, ph: TemplatePlaceholder) => {
    if (previewMode) return
    e.stopPropagation()
    const p = toCanvas(e.clientX, e.clientY)
    setSelectedId(ph.id)
    setDrag({ mode: 'resize', id: ph.id, startX: p.x, startY: p.y, origX: ph.x, origY: ph.y, origW: ph.w, origH: ph.h })
    ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
  }

  const updatePlaceholderRect = (id: string, rect: { x: number; y: number; w: number; h: number }) => {
    setDraft(d => ({
      ...d,
      placeholders: d.placeholders.map(p => (p.id === id ? { ...p, ...rect } : p))
    }))
  }

  const onCanvasPointerMove = (e: React.PointerEvent) => {
    if (!drag) return
    const p = toCanvas(e.clientX, e.clientY)
    if (drag.mode === 'draw') {
      setGhost({
        x: Math.min(drag.startX, p.x),
        y: Math.min(drag.startY, p.y),
        w: Math.abs(p.x - drag.startX),
        h: Math.abs(p.y - drag.startY)
      })
      return
    }
    if (!drag.id) return
    if (drag.mode === 'move') {
      updatePlaceholderRect(drag.id, {
        x: Math.round(clamp(drag.origX + (p.x - drag.startX), 0, CANVAS_W - drag.origW)),
        y: Math.round(clamp(drag.origY + (p.y - drag.startY), 0, CANVAS_H - drag.origH)),
        w: drag.origW,
        h: drag.origH
      })
    } else {
      updatePlaceholderRect(drag.id, {
        x: drag.origX,
        y: drag.origY,
        w: Math.round(clamp(drag.origW + (p.x - drag.startX), MIN_SIZE, CANVAS_W - drag.origX)),
        h: Math.round(clamp(drag.origH + (p.y - drag.startY), MIN_SIZE, CANVAS_H - drag.origY))
      })
    }
  }

  const onCanvasPointerUp = () => {
    if (drag?.mode === 'draw' && ghost && ghost.w >= MIN_SIZE && ghost.h >= MIN_SIZE) {
      const np: TemplatePlaceholder = {
        id: uid(),
        type: 'title',
        x: Math.round(ghost.x),
        y: Math.round(ghost.y),
        w: Math.round(ghost.w),
        h: Math.round(ghost.h),
        fontSize: DEFAULT_SLOT_FONT.title,
        align: 'left'
      }
      setDraft(d => ({ ...d, placeholders: [...d.placeholders, np] }))
      setSelectedId(np.id)
    }
    setDrag(null)
    setGhost(null)
  }

  const selected = draft.placeholders.find(p => p.id === selectedId) ?? null

  const updateSelected = (patch: Partial<TemplatePlaceholder>) => {
    if (!selectedId) return
    setDraft(d => ({
      ...d,
      placeholders: d.placeholders.map(p => (p.id === selectedId ? { ...p, ...patch } : p))
    }))
  }

  const deleteSelected = () => {
    if (!selectedId) return
    setDraft(d => ({ ...d, placeholders: d.placeholders.filter(p => p.id !== selectedId) }))
    setSelectedId(null)
  }

  const loadTemplate = (t: CustomTemplate) => {
    setDraft(JSON.parse(JSON.stringify(t)) as CustomTemplate)
    setSelectedId(null)
    setPreviewMode(false)
  }

  const createNew = () => {
    setDraft(newTemplate(templates.length + 1))
    setSelectedId(null)
    setPreviewMode(false)
  }

  const saveDraft = () => {
    onChange(upsertCustomTemplate(templates, draft))
    setSavedFlash(true)
    window.setTimeout(() => setSavedFlash(false), 1600)
  }

  const deleteTemplate = (id: string) => {
    onChange(removeCustomTemplate(templates, id))
    if (draft.id === id) {
      setDraft(newTemplate(templates.length))
      setSelectedId(null)
    }
  }

  const onBgUpload = async (files: File[]) => {
    const f = files[0]
    if (!f) return
    const asset = await fileToImageAsset(f)
    await putImageBlob(asset.id, asset.blob)
    await ensureImageUrl(asset.id)
    setDraft(d => ({ ...d, backgroundId: asset.id }))
    setTick(t => t + 1)
  }

  const [, setTick] = useState(0)
  const bgUrl = draft.backgroundId ? resolveImage(draft.backgroundId) : undefined
  const selectedTypeIsText = selected ? TEXT_TYPES.includes(selected.type) : false

  return (
    <div className="container designer">
      <aside className="d-side">
        <div className="d-side-head">
          <b>我的模板</b>
          <button className="btn btn-sm" onClick={createNew}>
            ＋ 新建
          </button>
        </div>
        {templates.length === 0 && <p className="d-hint">还没有自定义模板，点击"新建"开始设计。</p>}
        {templates.map(t => (
          <div
            key={t.id}
            className={`d-tpl-item${draft.id === t.id ? ' active' : ''}`}
            onClick={() => loadTemplate(t)}
          >
            <span className="d-tpl-name">{t.name}</span>
            <button
              className="del"
              title="删除模板"
              onClick={e => {
                e.stopPropagation()
                if (window.confirm(`确定删除模板「${t.name}」？`)) deleteTemplate(t.id)
              }}
            >
              ✕
            </button>
          </div>
        ))}
        <p className="d-hint">提示：在画布上按住鼠标拖出一个框即可创建占位区域；选中后可设置内容类型与样式。</p>
      </aside>

      <div className="d-canvas-wrap" ref={wrapRef}>
        <div className="d-toolbar">
          <button className="btn" onClick={onBack}>
            返回列表
          </button>
          <input
            className="d-name"
            value={draft.name}
            onChange={e => setDraft(d => ({ ...d, name: e.target.value }))}
            placeholder="模板名称"
          />
          <button className="btn" onClick={() => bgInputRef.current?.click()}>
            上传背景图
          </button>
          {draft.backgroundId && (
            <button
              className="btn"
              onClick={() => {
                if (draft.backgroundId) revokeImageUrl(draft.backgroundId)
                setDraft(d => ({ ...d, backgroundId: undefined }))
              }}
            >
              移除背景
            </button>
          )}
          <label className="d-color-label">
            底色
            <input
              type="color"
              value={draft.backgroundColor || '#efe6d8'}
              onChange={e => setDraft(d => ({ ...d, backgroundColor: e.target.value }))}
            />
          </label>
          <label className="d-color-label">
            <input type="checkbox" checked={previewMode} onChange={e => setPreviewMode(e.target.checked)} />
            预览填充效果
          </label>
          {!previewMode && (
            <label className="d-color-label">
              <input type="checkbox" checked={showGhost} onChange={e => setShowGhost(e.target.checked)} />
              框内显示内容
            </label>
          )}
          <button className="btn btn-primary" onClick={saveDraft}>
            保存模板
          </button>
          {savedFlash && <span className="d-saved">已保存</span>}
          <input
            ref={bgInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={e => {
              void onBgUpload(Array.from(e.target.files ?? []))
              e.target.value = ''
            }}
          />
        </div>

        <div
          className="d-canvas"
          ref={canvasRef}
          style={{ width: CANVAS_W * scale, height: CANVAS_H * scale }}
          onPointerDown={onCanvasPointerDown}
          onPointerMove={onCanvasPointerMove}
          onPointerUp={onCanvasPointerUp}
          onPointerCancel={onCanvasPointerUp}
        >
          {previewMode ? (
            <div style={{ transform: `scale(${scale})`, transformOrigin: '0 0', width: CANVAS_W, height: CANVAS_H }}>
              <CustomTemplateRenderer
                template={draft}
                product={demoProduct()}
                settings={defaultExportSettings}
                resolveImage={resolveImage}
              />
            </div>
          ) : (
            <div className="d-canvas-layer" style={{ position: 'absolute', inset: 0 }}>
              {bgUrl ? (
                <img className="bg" src={bgUrl} alt="" draggable={false} />
              ) : (
                <div className="d-canvas-bg" style={{ background: draft.backgroundColor || '#efe6d8' }} />
              )}
              {draft.placeholders.map(ph => (
                <div
                  key={ph.id}
                  className={`d-ph${selectedId === ph.id ? ' selected' : ''}${drag?.id === ph.id ? ' dragging' : ''}`}
                  style={{ left: ph.x * scale, top: ph.y * scale, width: ph.w * scale, height: ph.h * scale }}
                  onPointerDown={e => startMove(e, ph)}
                >
                  {showGhost && (
                    <div className="d-ph-content">
                      <div
                        style={{
                          width: ph.w,
                          height: ph.h,
                          transform: `scale(${scale})`,
                          transformOrigin: '0 0'
                        }}
                      >
                        <SlotContent
                          ph={ph}
                          product={demoProductData}
                          settings={defaultExportSettings}
                          resolveImage={resolveImage}
                        />
                      </div>
                    </div>
                  )}
                  <span className="d-ph-label">{SLOT_LABELS[ph.type]}</span>
                  {selectedId === ph.id && (
                    <span className="d-handle" onPointerDown={e => startResize(e, ph)} />
                  )}
                </div>
              ))}
              {ghost && (
                <div
                  className="d-ghost"
                  style={{ left: ghost.x * scale, top: ghost.y * scale, width: ghost.w * scale, height: ghost.h * scale }}
                />
              )}
            </div>
          )}
        </div>
      </div>

      <aside className="d-props">
        <b>属性</b>
        {!selected && <p className="d-hint">未选中占位区域。点击画布上的虚线框进行选择，或在空白处拖拽新建。</p>}
        {selected && (
          <>
            <label className="field">
              <span>内容类型</span>
              <select value={selected.type} onChange={e => updateSelected({ type: e.target.value as SlotType })}>
                {(Object.keys(SLOT_LABELS) as SlotType[]).map(t => (
                  <option key={t} value={t}>
                    {SLOT_LABELS[t]}
                  </option>
                ))}
              </select>
            </label>
            {selected.type === 'text' && (
              <label className="field">
                <span>静态文字</span>
                <textarea
                  value={selected.text ?? ''}
                  onChange={e => updateSelected({ text: e.target.value })}
                  rows={3}
                />
              </label>
            )}
            <div className="d-num-grid">
              <label className="field">
                <span>X</span>
                <NumField value={selected.x} min={0} max={CANVAS_W - selected.w} onCommit={n => updateSelected({ x: n })} />
              </label>
              <label className="field">
                <span>Y</span>
                <NumField value={selected.y} min={0} max={CANVAS_H - selected.h} onCommit={n => updateSelected({ y: n })} />
              </label>
              <label className="field">
                <span>宽</span>
                <NumField
                  value={selected.w}
                  min={MIN_SIZE}
                  max={CANVAS_W - selected.x}
                  onCommit={n => updateSelected({ w: n })}
                />
              </label>
              <label className="field">
                <span>高</span>
                <NumField
                  value={selected.h}
                  min={MIN_SIZE}
                  max={CANVAS_H - selected.y}
                  onCommit={n => updateSelected({ h: n })}
                />
              </label>
            </div>
            <label className="field">
              <span>字号（px）</span>
              <NumField value={selected.fontSize ?? 24} min={10} max={120} onCommit={n => updateSelected({ fontSize: n })} />
            </label>
            {selected.type === 'colors' && (
              <>
                <div className="field">
                  <span>显示样式</span>
                  <div className="radio-row">
                    <label>
                      <input
                        type="radio"
                        checked={(selected.colorStyle ?? 'dots') === 'dots'}
                        onChange={() => updateSelected({ colorStyle: 'dots' })}
                      />{' '}
                      圆点 + 名称
                    </label>
                    <label>
                      <input
                        type="radio"
                        checked={selected.colorStyle === 'photos'}
                        onChange={() => updateSelected({ colorStyle: 'photos' })}
                      />{' '}
                      图片方块 + 名称
                    </label>
                  </div>
                </div>
                {selected.colorStyle === 'photos' && (
                  <label className="field">
                    <span>图块大小（px，0 为自动）</span>
                    <NumField
                      value={selected.variantTile ?? 0}
                      min={0}
                      max={200}
                      onCommit={n => updateSelected({ variantTile: n === 0 ? undefined : n })}
                    />
                  </label>
                )}
              </>
            )}
            {selectedTypeIsText && (
              <>
                <label className="field">
                  <span>文字颜色</span>
                  <input
                    type="color"
                    value={selected.textColor || '#5a351d'}
                    onChange={e => updateSelected({ textColor: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>对齐</span>
                  <select
                    value={selected.align ?? 'left'}
                    onChange={e => updateSelected({ align: e.target.value as 'left' | 'center' | 'right' })}
                  >
                    <option value="left">左对齐</option>
                    <option value="center">居中</option>
                    <option value="right">右对齐</option>
                  </select>
                </label>
              </>
            )}
            <button className="btn btn-danger btn-sm" onClick={deleteSelected}>
              删除此占位区域
            </button>
          </>
        )}
      </aside>
    </div>
  )
}

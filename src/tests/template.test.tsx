import { describe, expect, test } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { Template } from '../components/Template'
import { demoProduct, blankProduct } from '../lib/product-factory'
import { defaultExportSettings } from '../lib/price'

const enSettings = { ...defaultExportSettings, lang: 'en' as const }

describe('Template 报价图（中文版默认）', () => {
  test('渲染标题 / 条款 / 色卡 / 规格表', () => {
    const p = demoProduct()
    render(<Template product={p} settings={defaultExportSettings} resolveImage={() => undefined} />)

    expect(screen.getByText('荷兰锅 / 汤锅')).toBeInTheDocument()
    expect(screen.getByText('Dutch Oven')).toBeInTheDocument()
    expect(screen.getByText('编号 DO-001')).toBeInTheDocument()
    expect(screen.getByText('贸易条款')).toBeInTheDocument()
    expect(screen.getByText('EXW, FOB')).toBeInTheDocument()
    expect(screen.getByText('报价有效期')).toBeInTheDocument()
    expect(screen.getByText('30 days')).toBeInTheDocument()
    expect(screen.getByText('可选颜色')).toBeInTheDocument()
    expect(screen.getByText('红色')).toBeInTheDocument()
    expect(screen.getByText('<100件')).toBeInTheDocument()
    expect(screen.getByText('≥100件')).toBeInTheDocument()
    expect(screen.getByText('¥61')).toBeInTheDocument()
    expect(screen.getByText('49*27.5*27')).toBeInTheDocument()
    expect(screen.getByText('珐琅铸铁锅，为日常美食烹饪而生')).toBeInTheDocument()
    expect(screen.getByText(/价格口径 · 裸锅出厂价/)).toBeInTheDocument()
  })

  test('英文版：大写标题 / 英文表头 / 英文色卡名', () => {
    const p = demoProduct()
    render(<Template product={p} settings={enSettings} resolveImage={() => undefined} />)
    expect(screen.getByText('DUTCH OVEN')).toBeInTheDocument()
    expect(screen.getByText('TRADE TERMS')).toBeInTheDocument()
    expect(screen.getByText('AVAILABLE COLORS')).toBeInTheDocument()
    expect(screen.getByText('< 100')).toBeInTheDocument()
    expect(screen.getByText('≥ 100')).toBeInTheDocument()
    expect(screen.getByText('ITEM NO. DO-001')).toBeInTheDocument()
    expect(screen.getByText(/PRICE TERMS · 裸锅出厂价/)).toBeInTheDocument()
    expect(screen.getByText('red')).toBeInTheDocument()
    expect(screen.getByText('royal blue')).toBeInTheDocument()
  })

  test('无编号与价格口径时不渲染对应节点', () => {
    const p = demoProduct()
    p.itemNo = ''
    p.priceNote = ''
    const { container } = render(<Template product={p} settings={defaultExportSettings} resolveImage={() => undefined} />)
    expect(container.querySelector('.tpl-itemno')).toBeNull()
    expect(container.querySelector('.tpl-price-note')).toBeNull()
  })

  test('无图片时显示占位提示', () => {
    const p = demoProduct()
    render(<Template product={p} settings={defaultExportSettings} resolveImage={() => undefined} />)
    expect(screen.getByText('暂无产品图片')).toBeInTheDocument()
  })

  test('无分界数量时使用单一价格列', () => {
    const p = blankProduct()
    p.name = '煎盘'
    p.specs[0] = { ...p.specs[0], model: '24cm', price1: 39 }
    render(<Template product={p} settings={defaultExportSettings} resolveImage={() => undefined} />)
    expect(screen.getByText('价格')).toBeInTheDocument()
    expect(screen.getByText('¥39')).toBeInTheDocument()
    expect(screen.queryByText('<100件')).not.toBeInTheDocument()
  })

  test('规则文案兜底：无文案时使用 fallback 卖点', () => {
    const p = blankProduct()
    p.nameEn = 'Dutch Oven'
    p.series = '珐琅系列'
    render(<Template product={p} settings={enSettings} resolveImage={() => undefined} />)
    expect(screen.getByText('Premium Enamel Finish')).toBeInTheDocument()
  })

  test('8 个规格触发紧凑档（单页）', () => {
    const p = demoProduct()
    p.specs = Array.from({ length: 8 }, (_, i) => ({
      id: `s${i}`,
      model: `${20 + i}cm`,
      price1: 10 + i
    }))
    const { container } = render(<Template product={p} settings={defaultExportSettings} resolveImage={() => undefined} />)
    expect(container.querySelector('.tpl--compact')).not.toBeNull()
    expect(screen.getByText('20cm')).toBeInTheDocument()
    expect(screen.getByText('27cm')).toBeInTheDocument()
    expect(screen.queryByText('页码')).not.toBeInTheDocument()
  })

  test('超过 8 个规格分页：第 2 页仅含后续规格并显示页码', () => {
    const p = demoProduct()
    p.specs = Array.from({ length: 17 }, (_, i) => ({
      id: `s${i}`,
      model: `S${i + 1}`,
      price1: 10 + i
    }))
    render(<Template product={p} settings={defaultExportSettings} resolveImage={() => undefined} pageIndex={1} />)
    expect(screen.getByText('S9')).toBeInTheDocument()
    expect(screen.getByText('S16')).toBeInTheDocument()
    expect(screen.queryByText('S17')).not.toBeInTheDocument()
    expect(screen.queryByText('S1')).not.toBeInTheDocument()
    expect(screen.getByText('2 / 3')).toBeInTheDocument()
    expect(screen.getByText(/续/)).toBeInTheDocument()
  })

  test('颜色超过 16 个时截断并显示 more', () => {
    const p = demoProduct()
    p.colors = Array.from({ length: 18 }, (_, i) => ({ name: `c${i + 1}`, hex: '#999999' }))
    render(<Template product={p} settings={defaultExportSettings} resolveImage={() => undefined} />)
    expect(screen.getByText('c1')).toBeInTheDocument()
    expect(screen.getByText('c16')).toBeInTheDocument()
    expect(screen.queryByText('c17')).not.toBeInTheDocument()
    expect(screen.getByText('+2 more')).toBeInTheDocument()
  })

  test('图左版式应用 gallery 布局类', () => {
    const p = demoProduct()
    p.layout = 'gallery'
    const { container } = render(<Template product={p} settings={defaultExportSettings} resolveImage={() => undefined} />)
    expect(container.querySelector('.tpl-layout-gallery')).not.toBeNull()
    expect(screen.getByText('荷兰锅 / 汤锅')).toBeInTheDocument()
    expect(screen.getByText('¥61')).toBeInTheDocument()
  })

  test('极简版式：无大图占位、色卡与缩略图横排、更多规格行单页', () => {
    const p = demoProduct()
    p.layout = 'minimal'
    p.specs = Array.from({ length: 10 }, (_, i) => ({
      id: `s${i}`,
      model: `${20 + i}cm`,
      price1: 10 + i
    }))
    const { container } = render(<Template product={p} settings={defaultExportSettings} resolveImage={() => undefined} />)
    expect(container.querySelector('.tpl-layout-minimal')).not.toBeNull()
    expect(container.querySelector('.tpl-img-placeholder')).toBeNull()
    expect(container.querySelector('.tpl-minimal-strip')).not.toBeNull()
    expect(screen.getByText('可选颜色')).toBeInTheDocument()
    expect(screen.getByText('29cm')).toBeInTheDocument()
    expect(screen.queryByText('页码')).not.toBeInTheDocument()
  })

  test('新增配色主题类名生效', () => {
    const p = demoProduct()
    p.theme = 'noir'
    const { container: c1 } = render(<Template product={p} settings={defaultExportSettings} resolveImage={() => undefined} />)
    expect(c1.querySelector('.tpl--noir')).not.toBeNull()
    cleanup()
    p.theme = 'azure'
    const { container: c2 } = render(<Template product={p} settings={defaultExportSettings} resolveImage={() => undefined} />)
    expect(c2.querySelector('.tpl--azure')).not.toBeNull()
  })
})

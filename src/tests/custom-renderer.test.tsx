import { describe, expect, test } from 'vitest'
import { render, screen } from '@testing-library/react'
import { CustomTemplateRenderer } from '../components/CustomTemplateRenderer'
import { demoProduct } from '../lib/product-factory'
import { defaultExportSettings } from '../lib/price'
import type { CustomTemplate } from '../types'

const enSettings = { ...defaultExportSettings, lang: 'en' as const }

function makeTemplate(overrides: Partial<CustomTemplate> = {}): CustomTemplate {
  return {
    id: 'ct1',
    name: '设计模板',
    backgroundColor: '#ffffff',
    placeholders: [],
    createdAt: Date.now(),
    ...overrides
  }
}

describe('CustomTemplateRenderer 填充引擎', () => {
  test('填充标题 / 副标题 / 编号 / 表格 / 条款 / 静态文字（英文版）', () => {
    const t = makeTemplate({
      placeholders: [
        { id: 'a', type: 'title', x: 0, y: 0, w: 700, h: 80 },
        { id: 'b', type: 'subtitle', x: 0, y: 90, w: 400, h: 50 },
        { id: 'c', type: 'itemNo', x: 0, y: 150, w: 300, h: 40 },
        { id: 'd', type: 'table', x: 80, y: 700, w: 1296, h: 260 },
        { id: 'e', type: 'terms', x: 1000, y: 40, w: 380, h: 70 },
        { id: 'f', type: 'text', x: 0, y: 980, w: 400, h: 30, text: '工厂直供' }
      ]
    })
    render(
      <CustomTemplateRenderer template={t} product={demoProduct()} settings={enSettings} resolveImage={() => undefined} />
    )
    expect(screen.getByText('DUTCH OVEN')).toBeInTheDocument()
    expect(screen.getByText('荷兰锅 / 汤锅')).toBeInTheDocument()
    expect(screen.getByText('ITEM NO. DO-001')).toBeInTheDocument()
    expect(screen.getByText('¥61')).toBeInTheDocument()
    expect(screen.getByText('EXW, FOB')).toBeInTheDocument()
    expect(screen.getByText('30 days')).toBeInTheDocument()
    expect(screen.getByText('工厂直供')).toBeInTheDocument()
  })

  test('卖点与色卡填充（无数据时走规则兜底）', () => {
    const t = makeTemplate({
      placeholders: [
        { id: 'p', type: 'points', x: 0, y: 800, w: 1296, h: 120 },
        { id: 'c', type: 'colors', x: 0, y: 600, w: 700, h: 60 }
      ]
    })
    render(
      <CustomTemplateRenderer template={t} product={demoProduct()} settings={enSettings} resolveImage={() => undefined} />
    )
    expect(screen.getByText('Premium Enamel Finish')).toBeInTheDocument()
    expect(screen.getByText('red')).toBeInTheDocument()
    expect(screen.getByText('royal blue')).toBeInTheDocument()
  })

  test('无图片时主图占位不渲染', () => {
    const t = makeTemplate({
      placeholders: [{ id: 'img', type: 'image', x: 900, y: 100, w: 450, h: 380 }]
    })
    const { container } = render(
      <CustomTemplateRenderer
        template={t}
        product={demoProduct()}
        settings={enSettings}
        resolveImage={() => undefined}
      />
    )
    expect(container.querySelector('.ctpl-img')).toBeNull()
  })

  test('色卡图片模式：有图渲染图片、无图渲染色块兜底', () => {
    const p = demoProduct()
    p.colors = [
      { name: '红色', hex: '#C93B2C', imageId: 'img-red' },
      { name: '白色', hex: '#FFFFFF' }
    ]
    const t = makeTemplate({
      placeholders: [
        { id: 'v', type: 'colors', x: 40, y: 300, w: 800, h: 160, colorStyle: 'photos' }
      ]
    })
    const { container } = render(
      <CustomTemplateRenderer
        template={t}
        product={p}
        settings={defaultExportSettings}
        resolveImage={id => (id === 'img-red' ? 'blob:red' : undefined)}
      />
    )
    expect(container.querySelector('.ctpl-variants')).not.toBeNull()
    const img = container.querySelector('.ctpl-variant img') as HTMLImageElement | null
    expect(img?.src).toBe('blob:red')
    expect(container.querySelector('.ctpl-variant-fallback')).not.toBeNull()
    expect(screen.getByText('白色')).toBeInTheDocument()
  })

  test('色卡圆点模式：有图时圆点显示为图片', () => {
    const p = demoProduct()
    p.colors = [
      { name: '红色', hex: '#C93B2C', imageId: 'img-red' },
      { name: '白色', hex: '#FFFFFF' }
    ]
    const t = makeTemplate({
      placeholders: [{ id: 'v', type: 'colors', x: 40, y: 300, w: 800, h: 60 }]
    })
    const { container } = render(
      <CustomTemplateRenderer
        template={t}
        product={p}
        settings={defaultExportSettings}
        resolveImage={id => (id === 'img-red' ? 'blob:red' : undefined)}
      />
    )
    const dotImg = container.querySelector('.ctpl-dot img') as HTMLImageElement | null
    expect(dotImg).not.toBeNull()
    expect(dotImg!.src).toBe('blob:red')
    expect(screen.getByText('红色')).toBeInTheDocument()
  })

  test('旧版 variants 占位迁移为 colors 图片模式', async () => {
    const { loadCustomTemplates } = await import('../lib/customTemplates')
    localStorage.setItem(
      'palgen.customTemplates.v1',
      JSON.stringify([
        {
          id: 't1',
          name: '旧模板',
          placeholders: [{ id: 'v', type: 'variants', x: 0, y: 0, w: 100, h: 100 }],
          createdAt: 1
        }
      ])
    )
    const list = loadCustomTemplates()
    expect(list[0].placeholders[0].type).toBe('colors')
    expect(list[0].placeholders[0].colorStyle).toBe('photos')
  })

  test('背景图 id 传入时渲染背景 img 节点', () => {
    const t = makeTemplate({
      backgroundId: 'bg-1',
      placeholders: [{ id: 'a', type: 'title', x: 0, y: 0, w: 600, h: 80 }]
    })
    const { container } = render(
      <CustomTemplateRenderer
        template={t}
        product={demoProduct()}
        settings={defaultExportSettings}
        resolveImage={id => (id === 'bg-1' ? 'blob:mock' : undefined)}
      />
    )
    const bg = container.querySelector('.ctpl-bg') as HTMLImageElement | null
    expect(bg).not.toBeNull()
    expect(bg!.src).toBe('blob:mock')
  })

  test('规格超多时表格截断显示提示行', () => {
    const p = demoProduct()
    p.specs = Array.from({ length: 40 }, (_, i) => ({ id: `s${i}`, model: `M${i + 1}`, price1: 1 + i }))
    const t = makeTemplate({
      placeholders: [{ id: 'd', type: 'table', x: 80, y: 300, w: 1296, h: 200, fontSize: 18 }]
    })
    render(
      <CustomTemplateRenderer template={t} product={p} settings={enSettings} resolveImage={() => undefined} />
    )
    expect(screen.getByText(/more sizes, contact sales/)).toBeInTheDocument()
    expect(screen.queryByText('M40')).not.toBeInTheDocument()
  })

  test('条款区域过小时字号自动缩小（所见即所得修复）', () => {
    const t = makeTemplate({
      placeholders: [{ id: 't', type: 'terms', x: 0, y: 0, w: 300, h: 50, fontSize: 40 }]
    })
    const { container } = render(
      <CustomTemplateRenderer
        template={t}
        product={demoProduct()}
        settings={enSettings}
        resolveImage={() => undefined}
      />
    )
    const terms = container.querySelector('.ctpl-terms') as HTMLElement
    expect(terms).not.toBeNull()
    expect(parseInt(terms.style.fontSize, 10)).toBeLessThan(40)
  })

  test('标题超出宽度时附加省略号样式', () => {
    const p = demoProduct()
    p.titleEn = 'Extra Long Professional Grade Product Title'
    const t = makeTemplate({
      placeholders: [{ id: 'a', type: 'title', x: 0, y: 0, w: 160, h: 60, fontSize: 40 }]
    })
    const { container } = render(
      <CustomTemplateRenderer template={t} product={p} settings={enSettings} resolveImage={() => undefined} />
    )
    expect(container.querySelector('.ctpl-ellipsis')).not.toBeNull()
  })
})

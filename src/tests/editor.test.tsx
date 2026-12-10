import { describe, expect, test } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { ProductEditor } from '../components/ProductEditor'
import { demoProduct } from '../lib/product-factory'
import type { AppSettings, CustomTemplate, Product } from '../types'

const settings: AppSettings = {
  ai: null,
  cutout: { provider: 'custom', apiKey: '', endpoint: 'http://localhost:7000/removebg' }
}

function makeTemplate(placeholders: CustomTemplate['placeholders']): CustomTemplate {
  return {
    id: 'tpl-x',
    name: '测试模板',
    backgroundColor: '#fff',
    placeholders,
    createdAt: Date.now()
  }
}

function renderEditor(product: Product, templates: CustomTemplate[]) {
  const p: Product = { ...product, customTemplateId: templates[0]?.id }
  return render(
    <ProductEditor
      product={p}
      settings={settings}
      seriesOptions={[]}
      customTemplates={templates}
      resolveImage={() => undefined}
      onUpdate={() => undefined}
      onBack={() => undefined}
      onOpenDesigner={() => undefined}
    />
  )
}

describe('ProductEditor 字段与模板占位匹配', () => {
  test('模板无文案类槽位时不显示中英文卖点与 AI 按钮', () => {
    const tpl = makeTemplate([{ id: 'b', type: 'table', x: 80, y: 700, w: 1296, h: 260 }])
    renderEditor(demoProduct(), [tpl])
    expect(screen.queryByText('中文卖点')).not.toBeInTheDocument()
    expect(screen.queryByText('English 卖点')).not.toBeInTheDocument()
    expect(screen.queryByText('副文案（中文一句话）')).not.toBeInTheDocument()
    expect(screen.queryByText(/主标题（英文大字/)).not.toBeInTheDocument()
    expect(screen.queryByText(/AI 生成英文版/)).not.toBeInTheDocument()
  })

  test('模板含卖点/副文案槽位时显示对应字段与 AI 按钮', () => {
    const tpl = makeTemplate([
      { id: 'p', type: 'points', x: 0, y: 0, w: 1296, h: 120 },
      { id: 't', type: 'tagline', x: 0, y: 200, w: 600, h: 50 }
    ])
    renderEditor(demoProduct(), [tpl])
    expect(screen.getByText('中文卖点')).toBeInTheDocument()
    expect(screen.getByText('English 卖点')).toBeInTheDocument()
    expect(screen.getByText('副文案（中文一句话）')).toBeInTheDocument()
    expect(screen.getByText(/AI 生成英文版/)).toBeInTheDocument()
    expect(screen.queryByText(/主标题（英文大字/)).not.toBeInTheDocument()
  })

  test('使用色卡槽位时显示颜色英文名字段', () => {
    const tpl = makeTemplate([{ id: 'c', type: 'colors', x: 0, y: 0, w: 400, h: 50 }])
    renderEditor(demoProduct(), [tpl])
    expect(screen.getByText(/颜色英文名/)).toBeInTheDocument()
  })

  test('未使用自定义模板（内置模板）时所有字段显示', () => {
    renderEditor(demoProduct(), [])
    expect(screen.getByText('中文卖点')).toBeInTheDocument()
    expect(screen.getByText('副文案（中文一句话）')).toBeInTheDocument()
    expect(screen.getByText(/颜色英文名/)).toBeInTheDocument()
  })
})

describe('ProductEditor 预览语言切换', () => {
  test('默认中文版预览标题为中文名，切英文版后为大写英文标题', () => {
    const tpl = makeTemplate([{ id: 'a', type: 'title', x: 0, y: 0, w: 600, h: 80 }])
    renderEditor(demoProduct(), [tpl])
    expect(screen.getByText('荷兰锅 / 汤锅')).toBeInTheDocument()

    fireEvent.click(screen.getByText('英文版'))
    expect(screen.getByText('DUTCH OVEN')).toBeInTheDocument()
    expect(screen.queryByText('荷兰锅 / 汤锅')).not.toBeInTheDocument()

    fireEvent.click(screen.getByText('中文版'))
    expect(screen.getByText('荷兰锅 / 汤锅')).toBeInTheDocument()
  })
})

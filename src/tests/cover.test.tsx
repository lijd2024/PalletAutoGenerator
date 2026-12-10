import { describe, expect, test } from 'vitest'
import { render, screen } from '@testing-library/react'
import { CoverSheet, type CoverData } from '../components/CoverSheet'

const data: CoverData = {
  company: 'ABC Trading Co., Ltd',
  title: 'PRODUCT CATALOG',
  titleCn: '产品货盘',
  date: '2026-12-09',
  entries: [
    { label: 'Dutch Oven', sub: '荷兰锅 / 汤锅', page: 2 },
    { label: 'Frying Pan', sub: '煎盘', page: 3 },
    { label: 'Saucepan', sub: '', page: 4 }
  ]
}

describe('CoverSheet 封面页', () => {
  test('渲染公司名 / 标题 / 日期 / 目录条目', () => {
    render(<CoverSheet data={data} />)
    expect(screen.getByText('ABC Trading Co., Ltd')).toBeInTheDocument()
    expect(screen.getByText('PRODUCT CATALOG')).toBeInTheDocument()
    expect(screen.getByText('产品货盘')).toBeInTheDocument()
    expect(screen.getByText('2026-12-09')).toBeInTheDocument()
    expect(screen.getByText('Dutch Oven')).toBeInTheDocument()
    expect(screen.getByText('荷兰锅 / 汤锅')).toBeInTheDocument()
    expect(screen.getByText('P2')).toBeInTheDocument()
    expect(screen.getByText('P3')).toBeInTheDocument()
    expect(screen.getByText('P4')).toBeInTheDocument()
  })

  test('少于等于 6 条目录用单列布局', () => {
    const { container } = render(<CoverSheet data={data} />)
    expect(container.querySelector('.cover-contents.single')).not.toBeNull()
  })

  test('超过 6 条目录用双列布局', () => {
    const many: CoverData = {
      ...data,
      entries: Array.from({ length: 8 }, (_, i) => ({ label: `Item ${i + 1}`, sub: '', page: i + 2 }))
    }
    const { container } = render(<CoverSheet data={many} />)
    expect(container.querySelector('.cover-contents.single')).toBeNull()
    expect(screen.getByText('Item 8')).toBeInTheDocument()
  })

  test('公司名为空时不渲染公司名节点', () => {
    const { container } = render(<CoverSheet data={{ ...data, company: '' }} />)
    expect(container.querySelector('.cover-company')).toBeNull()
  })
})

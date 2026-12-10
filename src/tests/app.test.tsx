import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import App from '../App'

describe('App 集成流程', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  test('首次启动自动生成示例产品并展示列表', async () => {
    render(<App />)
    expect(await screen.findByText('荷兰锅 / 汤锅')).toBeInTheDocument()
    expect(screen.getAllByText('珐琅系列').length).toBeGreaterThan(0)
    expect(screen.getByText('20cm · Dutch Oven')).toBeInTheDocument()
  })

  test('新建产品 → 命名 → 返回列表可见 → 可删除', async () => {
    render(<App />)
    await screen.findByText('荷兰锅 / 汤锅')

    fireEvent.click(screen.getByText('＋ 新建货盘'))
    expect(screen.getByText('基本信息')).toBeInTheDocument()
    expect(screen.getByText('实时预览')).toBeInTheDocument()

    fireEvent.change(screen.getByPlaceholderText('如 荷兰锅'), { target: { value: '测试煎锅' } })

    const backButtons = screen.getAllByText('返回列表')
    fireEvent.click(backButtons[0])
    expect(await screen.findByText('测试煎锅')).toBeInTheDocument()

    const deleteButtons = screen.getAllByTitle('删除')
    expect(deleteButtons).toHaveLength(2)
    fireEvent.click(deleteButtons[1])
    await waitFor(() => expect(screen.queryByText('测试煎锅')).not.toBeInTheDocument())
    expect(screen.getByText('荷兰锅 / 汤锅')).toBeInTheDocument()
  })

  test('列表搜索过滤', async () => {
    render(<App />)
    await screen.findByText('荷兰锅 / 汤锅')

    const input = screen.getByPlaceholderText('搜索型号 / 编号 / 品名')
    fireEvent.change(input, { target: { value: 'DO-001' } })
    expect(screen.getByText('荷兰锅 / 汤锅')).toBeInTheDocument()

    fireEvent.change(input, { target: { value: '不存在的关键词' } })
    expect(screen.getByText(/暂无产品/)).toBeInTheDocument()
  })

  test('系列筛选 chip', async () => {
    render(<App />)
    await screen.findByText('荷兰锅 / 汤锅')

    fireEvent.click(screen.getAllByText('珐琅系列')[0])
    expect(screen.getByText('荷兰锅 / 汤锅')).toBeInTheDocument()

    fireEvent.click(screen.getAllByText('全部')[0])
    expect(screen.getByText('荷兰锅 / 汤锅')).toBeInTheDocument()
  })
})

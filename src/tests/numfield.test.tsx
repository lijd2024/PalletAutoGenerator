import { describe, expect, test, vi } from 'vitest'
import { useState } from 'react'
import { fireEvent, render } from '@testing-library/react'
import { NumField } from '../components/NumField'

function Harness() {
  const [v, setV] = useState(24)
  return <NumField value={v} min={10} max={120} onCommit={n => setV(n)} />
}

describe('NumField 数字输入', () => {
  test('逐位输入不再被立即钳制（修复用户反馈的 bug）', () => {
    const onCommit = vi.fn()
    const { getByRole } = render(<NumField value={56} min={10} max={120} onCommit={onCommit} />)
    const input = getByRole('textbox') as HTMLInputElement
    expect(input.value).toBe('56')

    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: '5' } })
    expect(onCommit).toHaveBeenLastCalledWith(10)
    expect(input.value).toBe('5')

    fireEvent.change(input, { target: { value: '56' } })
    expect(onCommit).toHaveBeenLastCalledWith(56)
    expect(input.value).toBe('56')
  })

  test('失焦提交钳制值并恢复显示（真实受控用法）', () => {
    const { getByRole } = render(<Harness />)
    const input = getByRole('textbox') as HTMLInputElement
    expect(input.value).toBe('24')
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: '999' } })
    fireEvent.blur(input)
    expect(input.value).toBe('120')
  })

  test('清空后失焦恢复原值', () => {
    const onCommit = vi.fn()
    const { getByRole } = render(<NumField value={24} min={10} max={120} onCommit={onCommit} />)
    const input = getByRole('textbox') as HTMLInputElement
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: '' } })
    fireEvent.blur(input)
    expect(onCommit).toHaveBeenLastCalledWith(24)
    expect(input.value).toBe('24')
  })

  test('外部值变化同步显示', () => {
    const { getByRole, rerender } = render(<NumField value={20} min={10} max={120} onCommit={() => undefined} />)
    expect(getByRole('textbox').getAttribute('value')).toBe('20')
    rerender(<NumField value={32} min={10} max={120} onCommit={() => undefined} />)
    expect(getByRole('textbox').getAttribute('value')).toBe('32')
  })
})

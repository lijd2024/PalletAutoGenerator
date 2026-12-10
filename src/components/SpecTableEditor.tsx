import type { SpecRow } from '../types'
import { uid } from '../lib/id'

interface Props {
  specs: SpecRow[]
  onChange: (rows: SpecRow[]) => void
}

type NumericKey = 'height' | 'price1' | 'price2' | 'netWeight' | 'qtyPerBox' | 'grossWeight'

const NUMERIC: Array<{ key: NumericKey; label: string }> = [
  { key: 'height', label: '高度(cm)' },
  { key: 'price1', label: '单价1(¥)' },
  { key: 'price2', label: '单价2(¥)' },
  { key: 'netWeight', label: '单重(kg)' },
  { key: 'qtyPerBox', label: '装箱量' },
  { key: 'grossWeight', label: '毛重(kg)' }
]

function parseNum(raw: string): number | undefined {
  const t = raw.trim()
  if (!t) return undefined
  const n = Number(t)
  return Number.isFinite(n) ? n : undefined
}

export function SpecTableEditor({ specs, onChange }: Props) {
  const update = (id: string, patch: Partial<SpecRow>) => {
    onChange(specs.map(s => (s.id === id ? { ...s, ...patch } : s)))
  }

  return (
    <div>
      <div className="table-scroll">
        <table className="spec-table">
        <thead>
          <tr>
            <th>型号 *</th>
            {NUMERIC.map(f => (
              <th key={f.key}>{f.label}</th>
            ))}
            <th>箱规</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {specs.map(s => (
            <tr key={s.id}>
              <td>
                <input value={s.model} onChange={e => update(s.id, { model: e.target.value })} placeholder="如 20cm" />
              </td>
              {NUMERIC.map(f => (
                <td key={f.key}>
                  <input
                    value={s[f.key] ?? ''}
                    inputMode="decimal"
                    onChange={e => update(s.id, { [f.key]: parseNum(e.target.value) } as Partial<SpecRow>)}
                  />
                </td>
              ))}
              <td>
                <input value={s.boxSize ?? ''} onChange={e => update(s.id, { boxSize: e.target.value })} placeholder="49*27.5*27" />
              </td>
              <td>
                <button className="row-del" title="删除型号" onClick={() => onChange(specs.filter(x => x.id !== s.id))}>
                  ✕
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      <button className="btn btn-sm" onClick={() => onChange([...specs, { id: uid(), model: '' }])}>
        ＋ 添加型号
      </button>
    </div>
  )
}

import { useState } from 'react'

interface Props {
  value: number
  min: number
  max: number
  onCommit: (n: number) => void
}

export function NumField({ value, min, max, onCommit }: Props) {
  const [raw, setRaw] = useState<string | null>(null)
  const shown = raw ?? String(value)

  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n)))

  return (
    <input
      type="text"
      inputMode="numeric"
      value={shown}
      onFocus={() => setRaw(String(value))}
      onChange={e => {
        const v = e.target.value
        setRaw(v)
        const n = Number(v)
        if (v.trim() !== '' && Number.isFinite(n)) onCommit(clamp(n))
      }}
      onBlur={() => {
        if (raw !== null) {
          const n = Number(raw)
          onCommit(raw.trim() === '' || !Number.isFinite(n) ? value : clamp(n))
        }
        setRaw(null)
      }}
    />
  )
}

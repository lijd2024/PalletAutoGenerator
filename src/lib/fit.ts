export interface FontFit {
  fontSize: number
  ellipsis: boolean
}

export function estimateTextWidth(text: string, fontSize: number): number {
  let w = 0
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0
    if (code >= 0x2e80) {
      w += fontSize
    } else if (ch === ' ') {
      w += fontSize * 0.3
    } else if (ch >= 'A' && ch <= 'Z') {
      w += fontSize * 0.7
    } else if ((ch >= 'a' && ch <= 'z') || (ch >= '0' && ch <= '9')) {
      w += fontSize * 0.54
    } else {
      w += fontSize * 0.35
    }
  }
  return w
}

export function fitSingleLine(text: string, boxW: number, base: number, min: number): FontFit {
  let fs = Math.max(8, Math.round(base))
  const floor = Math.max(8, Math.round(min))
  while (fs > floor && estimateTextWidth(text, fs) > boxW) fs -= 1
  return { fontSize: fs, ellipsis: estimateTextWidth(text, fs) > boxW }
}

export function wrapLineCount(text: string, fontSize: number, boxW: number): number {
  let lines = 1
  let cur = 0
  for (const ch of text) {
    const cw = estimateTextWidth(ch, fontSize)
    if (cur + cw > boxW && cur > 0) {
      lines++
      cur = 0
    }
    cur += cw
  }
  return lines
}

export function fitWrapped(
  text: string,
  boxW: number,
  boxH: number,
  lineHeight: number,
  base: number,
  min: number
): FontFit {
  let fs = Math.max(8, Math.round(base))
  const floor = Math.max(8, Math.round(min))
  const fits = (f: number) => wrapLineCount(text, f, boxW * 0.96) * f * lineHeight <= boxH
  while (fs > floor && !fits(fs)) fs -= 1
  return { fontSize: fs, ellipsis: !fits(fs) }
}

export function fitTermsFont(
  phW: number,
  phH: number,
  vertical: boolean,
  value: string,
  base: number,
  min = 10
): number {
  let fs = Math.max(8, Math.round(base))
  const floor = Math.max(8, Math.round(min))
  const fits = (f: number) => {
    const needH = f * (0.58 * 1.3 + 1.15) + 14
    const valueW = estimateTextWidth(value, f)
    if (vertical) return needH <= phH / 2 - 10 && valueW <= phW - 24
    return needH <= phH && valueW <= phW / 2 - 24
  }
  while (fs > floor && !fits(fs)) fs -= 1
  return fs
}

export function fitPointsFont(
  phW: number,
  phH: number,
  vertical: boolean,
  points: Array<{ title: string; desc: string }>,
  base: number,
  min = 10
): number {
  const itemW = vertical ? phW - 8 : phW / 3 - 14
  const itemH = vertical ? phH / 3 - 10 : phH - 8
  let fs = Math.max(8, Math.round(base))
  const floor = Math.max(8, Math.round(min))
  const fits = (f: number) => {
    const titleOk = points.every(p => estimateTextWidth(p.title, f) <= itemW)
    const descOk = points.every(
      p => wrapLineCount(p.desc, f * 0.72, itemW * 0.96) * f * 0.72 * 1.3 + f * 1.3 <= itemH
    )
    return titleOk && descOk
  }
  while (fs > floor && !fits(fs)) fs -= 1
  return fs
}

export function fitColorsFont(phW: number, phH: number, names: string[], base: number, min = 10): number {
  let fs = Math.max(8, Math.round(base))
  const floor = Math.max(8, Math.round(min))
  const fits = (f: number) => {
    let rows = 1
    let cur = 0
    for (const name of names) {
      const w = 20 + estimateTextWidth(name, f) + 18
      if (cur + w > phW && cur > 0) {
        rows++
        cur = 0
      }
      cur += w
    }
    return rows * f * 1.6 <= phH
  }
  while (fs > floor && !fits(fs)) fs -= 1
  return fs
}

import { useEffect, useRef, useState } from 'react'
import type { CustomTemplate, ExportSettings, Product } from '../types'
import { Template } from './Template'
import { CustomTemplateRenderer } from './CustomTemplateRenderer'

const CANVAS_W = 1456
const CANVAS_H = 1024

interface Props {
  product: Product
  settings: ExportSettings
  resolveImage: (id: string) => string | undefined
  pageIndex?: number
  customTemplate?: CustomTemplate
}

export function PreviewPane({ product, settings, resolveImage, pageIndex = 0, customTemplate }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.4)

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const update = () => {
      const w = el.clientWidth
      if (w > 0) setScale(w / CANVAS_W)
    }
    update()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <div className="preview-wrap" ref={wrapRef}>
      <div style={{ height: CANVAS_H * scale }}>
        <div className="preview-stage" style={{ transform: `scale(${scale})` }}>
          {customTemplate ? (
            <CustomTemplateRenderer
              template={customTemplate}
              product={product}
              settings={settings}
              resolveImage={resolveImage}
            />
          ) : (
            <Template product={product} settings={settings} resolveImage={resolveImage} pageIndex={pageIndex} />
          )}
        </div>
      </div>
    </div>
  )
}

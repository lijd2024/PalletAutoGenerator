import { useRef } from 'react'
import type { ImageAsset } from '../types'

interface Props {
  images: ImageAsset[]
  resolveImage: (id: string) => string | undefined
  canCutout: boolean
  onAdd: (files: File[]) => void
  onRemove: (id: string) => void
  onMakeMain: (id: string) => void
  onCutout: (id: string) => void
}

function UploadIcon() {
  return (
    <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 16V5" />
      <path d="m7 9 5-5 5 5" />
      <path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
    </svg>
  )
}

export function ImageUploader({ images, resolveImage, canCutout, onAdd, onRemove, onMakeMain, onCutout }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <div className="uploader">
      <div className="uploader-drop" onClick={() => inputRef.current?.click()}>
        <UploadIcon />
        <b>点击上传产品图片</b>
        <span>支持 JPG、PNG、WebP 等格式，可多选</span>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={e => {
          const files = Array.from(e.target.files ?? [])
          if (files.length) onAdd(files)
          e.target.value = ''
        }}
      />
      {images.length > 0 && (
        <div className="uploader-grid">
          {images.map((img, idx) => {
            const url = resolveImage(img.id)
            return (
              <div className="uploader-item" key={img.id}>
                {url ? <img src={url} alt={img.name} /> : <div className="ph" />}
                {idx === 0 && <span className="badge">主图</span>}
                <div className="uploader-ops">
                  {idx !== 0 && <button onClick={() => onMakeMain(img.id)}>设为主图</button>}
                  <button
                    disabled={!canCutout}
                    title={canCutout ? '调用 remove.bg 自动抠图' : '请在服务设置中配置 remove.bg API Key'}
                    onClick={() => onCutout(img.id)}
                  >
                    抠图
                  </button>
                  <button className="danger" onClick={() => onRemove(img.id)}>
                    删除
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

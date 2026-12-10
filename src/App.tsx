import { useEffect, useState } from 'react'
import type { AppSettings, CustomTemplate, Product } from './types'
import { loadProducts, saveProducts, loadSettings, saveSettings } from './lib/storage'
import { loadCustomTemplates, saveCustomTemplates } from './lib/customTemplates'
import { applyBackup, buildBackup, downloadBackup } from './lib/backup'
import { blankProduct, demoProduct } from './lib/product-factory'
import { deleteImageBlob, ensureImageUrl, peekImageUrl, revokeImageUrl } from './lib/imageStore'
import { ProductList } from './components/ProductList'
import { ProductEditor } from './components/ProductEditor'
import { SettingsDialog } from './components/SettingsDialog'
import { ExportDialog } from './components/ExportDialog'
import { TemplateDesigner } from './components/TemplateDesigner'

type View = { name: 'list' } | { name: 'edit'; id: string } | { name: 'designer' }

export default function App() {
  const [products, setProducts] = useState<Product[] | null>(null)
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings())
  const [customTemplates, setCustomTemplates] = useState<CustomTemplate[]>(() => loadCustomTemplates())
  const [view, setView] = useState<View>({ name: 'list' })
  const [showSettings, setShowSettings] = useState(false)
  const [catalogExport, setCatalogExport] = useState(false)
  const [, setImageTick] = useState(0)

  useEffect(() => {
    let list = loadProducts()
    if (!list) {
      list = [demoProduct()]
      saveProducts(list)
    }
    const cts = loadCustomTemplates()
    const ids = new Set<string>()
    list.forEach(p => {
      p.images.forEach(i => ids.add(i.id))
      p.colors?.forEach(c => {
        if (c.imageId) ids.add(c.imageId)
      })
      p.specs?.forEach(s => {
        if (s.imageId) ids.add(s.imageId)
      })
    })
    cts.forEach(t => {
      if (t.backgroundId) ids.add(t.backgroundId)
    })
    setProducts(list)
    Promise.all(Array.from(ids).map(id => ensureImageUrl(id))).then(() => setImageTick(t => t + 1))
  }, [])

  useEffect(() => {
    if (products) saveProducts(products)
  }, [products])

  const resolveImage = (id: string) => peekImageUrl(id)

  if (!products) return <div className="app-loading">加载中…</div>

  const updateSettings = (s: AppSettings) => {
    setSettings(s)
    saveSettings(s)
    setShowSettings(false)
  }

  const updateCustomTemplates = (list: CustomTemplate[]) => {
    const removedBgIds = customTemplates
      .filter(t => !list.some(x => x.id === t.id) && t.backgroundId)
      .map(t => t.backgroundId!)
    removedBgIds.forEach(id => {
      void deleteImageBlob(id)
      revokeImageUrl(id)
    })
    setCustomTemplates(list)
    saveCustomTemplates(list)
  }

  const doExportBackup = async () => {
    downloadBackup(await buildBackup())
  }

  const doImportBackup = async (file: File) => {
    const r = await applyBackup(file)
    window.setTimeout(() => window.location.reload(), 800)
    return `恢复成功：${r.products} 个产品、${r.templates} 个模板、${r.images} 张图片，页面即将刷新…`
  }

  const current = view.name === 'edit' ? products.find(p => p.id === view.id) : undefined

  return (
    <>
      <header className="topbar">
        <div className="topbar-logo">盘</div>
        <div>
          <div className="topbar-title">货盘生成器</div>
          <div className="topbar-sub">Pallet Studio</div>
        </div>
        <div className="topbar-right">
          {(current || view.name === 'designer') && (
            <button className="btn" onClick={() => setView({ name: 'list' })}>
              返回列表
            </button>
          )}
          {!current && view.name !== 'designer' && (
            <button className="btn" onClick={() => setView({ name: 'designer' })}>
              模板设计
            </button>
          )}
        </div>
      </header>

      {view.name === 'designer' ? (
        <TemplateDesigner
          templates={customTemplates}
          resolveImage={resolveImage}
          onChange={updateCustomTemplates}
          onBack={() => setView({ name: 'list' })}
        />
      ) : current ? (
        <ProductEditor
          key={current.id}
          product={current}
          settings={settings}
          seriesOptions={Array.from(new Set(products.map(p => p.series).filter(Boolean)))}
          customTemplates={customTemplates}
          resolveImage={resolveImage}
          onUpdate={p => setProducts(list => (list ?? []).map(x => (x.id === p.id ? { ...p, updatedAt: Date.now() } : x)))}
          onBack={() => setView({ name: 'list' })}
          onOpenDesigner={() => setView({ name: 'designer' })}
        />
      ) : (
        <ProductList
          products={products}
          resolveImage={resolveImage}
          onEdit={id => setView({ name: 'edit', id })}
          onCreate={() => {
            const p = blankProduct()
            setProducts([...products, p])
            setView({ name: 'edit', id: p.id })
          }}
          onDelete={id => {
            const p = products.find(x => x.id === id)
            if (!p) return
            p.images.forEach(img => {
              void deleteImageBlob(img.id)
              revokeImageUrl(img.id)
            })
            setProducts(products.filter(x => x.id !== id))
          }}
          onExportCatalog={() => setCatalogExport(true)}
          onOpenSettings={() => setShowSettings(true)}
        />
      )}

      {showSettings && (
        <SettingsDialog
          settings={settings}
          onSave={updateSettings}
          onClose={() => setShowSettings(false)}
          onExportBackup={doExportBackup}
          onImportBackup={doImportBackup}
        />
      )}
      {catalogExport && (
        <ExportDialog
          products={products}
          customTemplates={customTemplates}
          resolveImage={resolveImage}
          onClose={() => setCatalogExport(false)}
        />
      )}
    </>
  )
}

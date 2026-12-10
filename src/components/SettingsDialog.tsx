import { useRef, useState } from 'react'
import type { AppSettings } from '../types'
import { Modal } from './Modal'

interface Props {
  settings: AppSettings
  onSave: (s: AppSettings) => void
  onClose: () => void
  onExportBackup: () => Promise<void>
  onImportBackup: (file: File) => Promise<string>
}

export function SettingsDialog({ settings, onSave, onClose, onExportBackup, onImportBackup }: Props) {
  const [aiBase, setAiBase] = useState(settings.ai?.baseURL ?? 'https://api.openai.com/v1')
  const [aiModel, setAiModel] = useState(settings.ai?.model ?? 'gpt-4o-mini')
  const [aiKey, setAiKey] = useState(settings.ai?.apiKey ?? '')
  const [provider, setProvider] = useState(settings.cutout?.provider ?? 'custom')
  const [rbKey, setRbKey] = useState(settings.cutout?.apiKey ?? '')
  const [endpoint, setEndpoint] = useState(settings.cutout?.endpoint ?? DEFAULT_ENDPOINT)
  const [backupBusy, setBackupBusy] = useState('')
  const [backupMsg, setBackupMsg] = useState('')
  const importRef = useRef<HTMLInputElement>(null)

  const doExport = async () => {
    setBackupBusy('正在打包备份…')
    setBackupMsg('')
    try {
      await onExportBackup()
      setBackupMsg('备份文件已下载')
    } catch (e) {
      setBackupMsg(e instanceof Error ? e.message : String(e))
    } finally {
      setBackupBusy('')
    }
  }

  const doImport = async (file: File) => {
    setBackupBusy('正在恢复数据…')
    setBackupMsg('')
    try {
      const msg = await onImportBackup(file)
      setBackupMsg(msg)
    } catch (e) {
      setBackupMsg(e instanceof Error ? e.message : String(e))
    } finally {
      setBackupBusy('')
    }
  }

  return (
    <Modal title="服务设置" onClose={onClose}>
      <div className="form-grid">
        <label className="field field-full">
          <span>AI Base URL（OpenAI 兼容接口）</span>
          <input value={aiBase} onChange={e => setAiBase(e.target.value)} placeholder="https://api.openai.com/v1" />
        </label>
        <label className="field">
          <span>AI 模型</span>
          <input value={aiModel} onChange={e => setAiModel(e.target.value)} placeholder="gpt-4o-mini" />
        </label>
        <label className="field">
          <span>AI API Key</span>
          <input type="password" value={aiKey} onChange={e => setAiKey(e.target.value)} placeholder="留空则用内置规则生成文案" />
        </label>
        <div className="field field-full">
          <span>自动抠图服务</span>
          <div className="radio-row">
            <label>
              <input type="radio" checked={provider === 'custom'} onChange={() => setProvider('custom')} /> 自部署 rembg
            </label>
            <label>
              <input type="radio" checked={provider === 'removebg'} onChange={() => setProvider('removebg')} /> remove.bg 云服务
            </label>
          </div>
        </div>
        {provider === 'custom' ? (
          <label className="field field-full">
            <span>自部署端点地址</span>
            <input value={endpoint} onChange={e => setEndpoint(e.target.value)} placeholder={DEFAULT_ENDPOINT} />
          </label>
        ) : (
          <label className="field field-full">
            <span>remove.bg API Key</span>
            <input type="password" value={rbKey} onChange={e => setRbKey(e.target.value)} placeholder="在 remove.bg/dashboard 获取" />
          </label>
        )}
        <div className="field field-full">
          <span>数据备份与恢复</span>
          <div className="radio-row">
            <button className="btn" disabled={Boolean(backupBusy)} onClick={doExport}>
              导出备份文件
            </button>
            <button className="btn" disabled={Boolean(backupBusy)} onClick={() => importRef.current?.click()}>
              导入恢复
            </button>
            <input
              ref={importRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={e => {
                const f = e.target.files?.[0]
                if (f) void doImport(f)
                e.target.value = ''
              }}
            />
          </div>
          <p className="hint">备份包含全部产品、图片、自定义模板与设置；恢复完成后页面会自动刷新。</p>
        </div>
      </div>
      {backupMsg && <div className="export-preview">{backupMsg}</div>}
      <p className="hint">密钥仅保存在本机浏览器（localStorage），不会上传到任何服务器。自部署端点示例：{DEFAULT_ENDPOINT}</p>
      <div className="modal-actions">
        <button className="btn" onClick={onClose}>
          取消
        </button>
        <button
          className="btn btn-primary"
          onClick={() =>
            onSave({
              ai: aiKey.trim() ? { baseURL: aiBase.trim(), apiKey: aiKey.trim(), model: aiModel.trim() } : null,
              cutout: { provider, apiKey: rbKey.trim(), endpoint: endpoint.trim() || DEFAULT_ENDPOINT }
            })
          }
        >
          保存
        </button>
      </div>
    </Modal>
  )
}

const DEFAULT_ENDPOINT = 'http://localhost:7000/removebg'

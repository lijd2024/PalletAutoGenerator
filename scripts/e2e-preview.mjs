import fs from 'node:fs'
import { chromium } from 'playwright-core'

const template = {
  id: 'tpl-1',
  name: '模板1',
  backgroundColor: '#e8eef5',
  placeholders: [
    { id: 'ph1', type: 'title', x: 40, y: 40, w: 660, h: 90, fontSize: 56 },
    { id: 'ph2', type: 'subtitle', x: 40, y: 135, w: 400, h: 60, fontSize: 34 },
    { id: 'ph3', type: 'colors', x: 40, y: 210, w: 420, h: 36, fontSize: 16 },
    { id: 'ph4', type: 'image', x: 1150, y: 30, w: 250, h: 230 },
    { id: 'ph5', type: 'terms', x: 150, y: 390, w: 420, h: 80, fontSize: 20 },
    { id: 'ph6', type: 'table', x: 80, y: 520, w: 1296, h: 230, fontSize: 18 },
    { id: 'ph7', type: 'text', x: 80, y: 940, w: 300, h: 40, fontSize: 24, text: 'test' }
  ],
  createdAt: Date.now()
}

const product = {
  id: 'p-demo',
  itemNo: '1',
  name: '翡翠',
  nameEn: 'Green Jade',
  series: '',
  colorsText: '绿色/白色',
  colors: [
    { name: '绿色', hex: '#3f8f5f' },
    { name: '白色', hex: '#ffffff' }
  ],
  images: [],
  specs: [
    { id: 's1', model: '12cm', height: 12, price1: 21, netWeight: 2 },
    { id: 's2', model: '13cm', height: 13, price1: 44, netWeight: 34, qtyPerBox: 4, grossWeight: 346 }
  ],
  minQty: 0,
  priceNote: '',
  tradeTerms: 'EXW, FOB',
  validDays: '30 days',
  titleEn: 'Green Jade',
  tagline: '',
  points: [],
  theme: 'classic',
  layout: 'classic',
  customTemplateId: 'tpl-1',
  updatedAt: Date.now()
}

const browser = await chromium.launch({ channel: 'msedge', headless: true })
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
const pageErrors = []
const consoleErrors = []
page.on('pageerror', e => pageErrors.push(String(e)))
page.on('console', m => {
  if (m.type() === 'error') consoleErrors.push(m.text())
})

await page.addInitScript(
  data => {
    localStorage.setItem('palgen.products.v1', JSON.stringify(data.products))
    localStorage.setItem('palgen.customTemplates.v1', JSON.stringify(data.templates))
  },
  { products: [product], templates: [template] }
)

await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' })
await page.waitForSelector('.product-card', { timeout: 15000 })
await page.screenshot({ path: 'test-artifacts/list-page.png' })
await page.click('.product-card')
await page.waitForSelector('.ctpl-slot', { timeout: 15000 })
await page.waitForTimeout(600)

const slots = await page.$$eval('.ctpl-slot', els =>
  els.map(el => ({
    sw: el.scrollWidth,
    cw: el.clientWidth,
    sh: el.scrollHeight,
    ch: el.clientHeight,
    label: el.querySelector('.ctpl-terms') ? 'terms' : el.querySelector('.ctpl-table') ? 'table' : 'other'
  }))
)
const overflow = slots.filter(s => s.sw > s.cw + 2 || s.sh > s.ch + 2)

fs.mkdirSync('test-artifacts', { recursive: true })
await page.screenshot({ path: 'test-artifacts/editor-preview.png' })

await page.click('text=返回列表')
await page.waitForSelector('.product-card', { timeout: 15000 })
await page.click('text=模板设计')
await page.waitForSelector('.d-ph-content', { timeout: 15000 })
await page.waitForTimeout(400)
const ghostCount = await page.$$eval('.d-ph-content', els => els.length)
await page.screenshot({ path: 'test-artifacts/designer-ghost.png' })

await page.click('text=返回列表')
await page.waitForSelector('.product-card', { timeout: 15000 })
await page.click('.product-card')
await page.waitForSelector('.ctpl-slot', { timeout: 15000 })
const zhTitle = await page.$$eval('.ctpl-slot', els => els.map(e => e.textContent ?? '').join('|'))
await page.click('text=导出图片 / PDF')
await page.waitForSelector('.modal-box', { timeout: 15000 })
await page.click('text=美金 $')
await page.waitForTimeout(500)
await page.screenshot({ path: 'test-artifacts/export-usd-english.png' })
const usdPreview = await page.$$eval('.export-previewpane .ctpl-slot', els => els.map(e => e.textContent ?? '').join('|'))

await browser.close()

const result = {
  overflowCount: overflow.length,
  overflow,
  ghostCount,
  zhTitlePreview: zhTitle,
  usdPreviewHasEnglishTitle: usdPreview.includes('GREEN JADE'),
  usdPreview,
  pageErrors,
  consoleErrors
}
console.log(JSON.stringify(result, null, 2))
fs.writeFileSync('test-artifacts/e2e-result.json', JSON.stringify(result, null, 2))
if (overflow.length > 0 || pageErrors.length > 0 || !usdPreview.includes('GREEN JADE')) process.exit(1)

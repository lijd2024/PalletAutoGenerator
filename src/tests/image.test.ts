import { afterEach, describe, expect, test, vi } from 'vitest'
import { DEFAULT_CUTOUT_ENDPOINT, isCutoutReady, removeBackground } from '../lib/image'
import type { CutoutConfig } from '../types'

const customCfg = (endpoint = DEFAULT_CUTOUT_ENDPOINT): CutoutConfig => ({
  provider: 'custom',
  apiKey: '',
  endpoint
})

const removeBgCfg = (apiKey = 'test-key'): CutoutConfig => ({
  provider: 'removebg',
  apiKey,
  endpoint: ''
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('isCutoutReady', () => {
  test('自部署模式看端点', () => {
    expect(isCutoutReady(customCfg())).toBe(true)
    expect(isCutoutReady(customCfg(''))).toBe(false)
    expect(isCutoutReady(customCfg('   '))).toBe(false)
  })

  test('remove.bg 模式看 Key', () => {
    expect(isCutoutReady(removeBgCfg('k'))).toBe(true)
    expect(isCutoutReady(removeBgCfg(''))).toBe(false)
  })
})

describe('removeBackground', () => {
  test('自部署模式 POST 到端点并返回 blob', async () => {
    const fetchMock = vi.fn(async () => new Response('fake-png', { status: 200, headers: { 'Content-Type': 'image/png' } }))
    vi.stubGlobal('fetch', fetchMock)

    const input = new Blob(['src'], { type: 'image/jpeg' })
    const out = await removeBackground(input, customCfg())

    expect(out.type).toBe('image/png')
    expect(out.size).toBe('fake-png'.length)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe(DEFAULT_CUTOUT_ENDPOINT)
    expect(init.method).toBe('POST')
    const body = init.body as FormData
    expect(body.get('image_file')).toBeInstanceOf(Blob)
  })

  test('自部署端点去除尾部斜杠', async () => {
    const fetchMock = vi.fn(async () => new Response(new Blob(), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await removeBackground(new Blob(), customCfg('http://localhost:7000/removebg/'))

    const [url] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('http://localhost:7000/removebg')
  })

  test('remove.bg 模式带 X-Api-Key 头', async () => {
    const fetchMock = vi.fn(async () => new Response(new Blob(), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await removeBackground(new Blob(), removeBgCfg('my-key'))

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://api.remove.bg/v1.0/removebg')
    expect((init.headers as Record<string, string>)['X-Api-Key']).toBe('my-key')
  })

  test('非 200 响应抛出含状态码的错误', async () => {
    const fetchMock = vi.fn(async () => new Response('quota exceeded', { status: 402 }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(removeBackground(new Blob(), customCfg())).rejects.toThrow('402')
    await expect(removeBackground(new Blob(), removeBgCfg())).rejects.toThrow('402')
  })
})

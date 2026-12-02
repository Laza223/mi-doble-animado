import { beforeEach, describe, expect, it, vi } from 'vitest'

const { getOrderByToken, signedKitUrl, recordDownload, redirect } = vi.hoisted(() => ({
  getOrderByToken: vi.fn(),
  signedKitUrl: vi.fn(),
  recordDownload: vi.fn(),
  // Como el `redirect` real de Next: corta la ejecución tirando.
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`)
  }),
}))
vi.mock('next/navigation', () => ({ redirect }))
vi.mock('@/server/orders', () => ({ getOrderByToken, ORDER_TOKEN_RE: /^[A-Za-z0-9_-]{43}$/ }))
vi.mock('@/server/kit', () => ({ isKitFile: (v: unknown) => v === 'zip' || v === 'pdf', signedKitUrl, recordDownload }))
vi.mock('@/server/payments/checkout', () => ({ openCheckout: vi.fn() }))

import { downloadKitFile } from './actions'

const TOKEN = 'a'.repeat(43)
const PAGE = `/descarga/${TOKEN}`
const SIGNED = 'http://127.0.0.1:57321/storage/v1/object/sign/kit/mi-doble-animado.zip?token=x'
const order = (paymentStatus: string) => ({ id: '11111111-1111-4111-8111-111111111111', accessToken: TOKEN, paymentStatus })

beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(console, 'info').mockImplementation(() => {})
  signedKitUrl.mockResolvedValue(SIGNED)
  recordDownload.mockResolvedValue(undefined)
})

describe('descarga del kit', () => {
  it('con el pago aprobado: registra la descarga y entrega el link firmado', async () => {
    getOrderByToken.mockResolvedValue(order('approved'))
    await expect(downloadKitFile(TOKEN, 'zip')).rejects.toThrow(`REDIRECT:${SIGNED}`)
    expect(recordDownload).toHaveBeenCalledWith('11111111-1111-4111-8111-111111111111', 'zip')
  })

  it.each(['pending', 'rejected', 'refunded', 'charged_back'])('con el pago %s: no firma ni registra nada', async (status) => {
    getOrderByToken.mockResolvedValue(order(status))
    await expect(downloadKitFile(TOKEN, 'zip')).rejects.toThrow(`REDIRECT:${PAGE}`)
    expect(signedKitUrl).not.toHaveBeenCalled()
    expect(recordDownload).not.toHaveBeenCalled()
  })

  it('con un link que no existe: no entrega nada', async () => {
    getOrderByToken.mockResolvedValue(null)
    await expect(downloadKitFile(TOKEN, 'pdf')).rejects.toThrow(`REDIRECT:${PAGE}`)
    expect(signedKitUrl).not.toHaveBeenCalled()
  })

  it('con un archivo que no es del kit: ni mira el pedido', async () => {
    await expect(downloadKitFile(TOKEN, '../secreto')).rejects.toThrow(`REDIRECT:${PAGE}`)
    expect(getOrderByToken).not.toHaveBeenCalled()
  })

  it('con un token mal formado: va al inicio sin tocar la base', async () => {
    await expect(downloadKitFile('../../otra-ruta', 'zip')).rejects.toThrow('REDIRECT:/')
    expect(getOrderByToken).not.toHaveBeenCalled()
  })

  it('si el archivo todavía no está subido: avisa y no registra una descarga que no pasó', async () => {
    getOrderByToken.mockResolvedValue(order('approved'))
    signedKitUrl.mockResolvedValue(null)
    await expect(downloadKitFile(TOKEN, 'zip')).rejects.toThrow(`REDIRECT:${PAGE}?error=descarga`)
    expect(recordDownload).not.toHaveBeenCalled()
  })

  it('si no se puede registrar la descarga: no entrega el archivo', async () => {
    getOrderByToken.mockResolvedValue(order('approved'))
    recordDownload.mockRejectedValue(new Error('base caída'))
    await expect(downloadKitFile(TOKEN, 'zip')).rejects.toThrow(`REDIRECT:${PAGE}?error=descarga`)
  })
})

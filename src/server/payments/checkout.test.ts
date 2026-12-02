import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Order } from '@/server/orders'
import type { PaymentGateway } from './gateway'

const syncOrderPayment = vi.fn()
const getOrderById = vi.fn()
const setCheckout = vi.fn()
vi.mock('./confirm', () => ({ syncOrderPayment }))
vi.mock('@/server/orders', () => ({ getOrderById, setCheckout }))

const NOW = Date.UTC(2026, 11, 1, 20, 0, 0)
const ORDER: Order = {
  id: '11111111-1111-4111-8111-111111111111',
  accessToken: 'a'.repeat(43),
  amountCents: 4_950_000,
  customerEmail: 'a@b.com',
  source: 'directo',
  paymentStatus: 'pending',
  mpOrderId: null,
  paidMpOrderId: null,
  mpOperationId: null,
  paidAt: null,
  linkEmailedAt: null,
  checkoutUrl: null,
  checkoutExpiresAt: null,
}

const createCheckout = vi.fn()
const gateway: PaymentGateway = { name: 'mercadopago', createCheckout, getOrder: vi.fn() }

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, 'info').mockImplementation(() => {})
  createCheckout.mockResolvedValue({ mpOrderId: 'ORD2AAAAAAAAA', checkoutUrl: 'https://www.mercadopago.com.ar/nuevo', expiresAt: new Date(NOW + 3_600_000) })
  syncOrderPayment.mockResolvedValue(true)
})

describe('openCheckout (bloquear el 2.º pago)', () => {
  it('pedido nuevo: crea el link con el precio del pedido y lo guarda', async () => {
    const { openCheckout } = await import('./checkout')
    const target = await openCheckout({ ...ORDER, amountCents: 4_500_000 }, gateway, NOW)
    expect(target).toEqual({ kind: 'checkout', url: 'https://www.mercadopago.com.ar/nuevo' })
    expect(createCheckout).toHaveBeenCalledWith(expect.objectContaining({ amountCents: 4_500_000, externalReference: ORDER.id, payerEmail: 'a@b.com' }))
    expect(setCheckout).toHaveBeenCalledWith(ORDER.id, expect.objectContaining({ checkoutUrl: 'https://www.mercadopago.com.ar/nuevo' }))
    expect(syncOrderPayment).not.toHaveBeenCalled()
  })

  it('si Mercado Pago ya tiene un pago aprobado, no abre otro cobro', async () => {
    const { openCheckout } = await import('./checkout')
    const withLink = { ...ORDER, checkoutUrl: 'https://www.mercadopago.com.ar/viejo', checkoutExpiresAt: new Date(NOW + 3_000_000).toISOString() }
    getOrderById.mockResolvedValue({ ...withLink, paymentStatus: 'approved' })
    expect(await openCheckout(withLink, gateway, NOW)).toEqual({ kind: 'order' })
    expect(createCheckout).not.toHaveBeenCalled()
  })

  it('después de un rechazo abre un link nuevo: la order de MP anterior quedó cerrada', async () => {
    const { openCheckout } = await import('./checkout')
    const withLink = { ...ORDER, paymentStatus: 'rejected' as const, checkoutUrl: 'https://www.mercadopago.com.ar/viejo', checkoutExpiresAt: new Date(NOW + 30 * 60_000).toISOString() }
    getOrderById.mockResolvedValue(withLink)
    expect(await openCheckout(withLink, gateway, NOW)).toEqual({ kind: 'checkout', url: 'https://www.mercadopago.com.ar/nuevo' })
  })

  it('reusa el link vigente en vez de abrir otro', async () => {
    const { openCheckout } = await import('./checkout')
    const withLink = { ...ORDER, checkoutUrl: 'https://www.mercadopago.com.ar/viejo', checkoutExpiresAt: new Date(NOW + 30 * 60_000).toISOString() }
    getOrderById.mockResolvedValue(withLink)
    expect(await openCheckout(withLink, gateway, NOW)).toEqual({ kind: 'checkout', url: 'https://www.mercadopago.com.ar/viejo' })
    expect(createCheckout).not.toHaveBeenCalled()
  })

  it('con el link vencido (o por vencer) crea uno nuevo', async () => {
    const { openCheckout } = await import('./checkout')
    const withLink = { ...ORDER, checkoutUrl: 'https://www.mercadopago.com.ar/viejo', checkoutExpiresAt: new Date(NOW + 5 * 60_000).toISOString() }
    getOrderById.mockResolvedValue(withLink)
    expect(await openCheckout(withLink, gateway, NOW)).toEqual({ kind: 'checkout', url: 'https://www.mercadopago.com.ar/nuevo' })
  })

  it('si Mercado Pago no contesta, no abre ningún cobro', async () => {
    const { openCheckout } = await import('./checkout')
    syncOrderPayment.mockResolvedValue(false)
    const withLink = { ...ORDER, checkoutUrl: 'https://www.mercadopago.com.ar/viejo', checkoutExpiresAt: new Date(NOW + 3_000_000).toISOString() }
    await expect(openCheckout(withLink, gateway, NOW)).rejects.toThrow(/Mercado Pago/)
    expect(createCheckout).not.toHaveBeenCalled()
  })

  it('pedido aprobado, devuelto o desconocido: nunca abre cobro', async () => {
    const { openCheckout } = await import('./checkout')
    for (const paymentStatus of ['approved', 'refunded', 'charged_back'] as const) {
      expect(await openCheckout({ ...ORDER, paymentStatus }, gateway, NOW)).toEqual({ kind: 'order' })
    }
    expect(createCheckout).not.toHaveBeenCalled()
  })
})

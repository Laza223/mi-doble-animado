import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { operatorAlertMail } from '@/server/mailer'
import type { GatewayPayment } from './gateway'

const { applyGatewayPayment, getOrderById, sendMail } = vi.hoisted(() => ({ applyGatewayPayment: vi.fn(), getOrderById: vi.fn(), sendMail: vi.fn() }))
vi.mock('./apply-payment', () => ({ applyGatewayPayment }))
vi.mock('@/server/orders', () => ({ getOrderById, markLinkEmailed: vi.fn(), ordersPaymentStore: {} }))
vi.mock('@/server/mailer', async (orig) => ({ ...(await orig<typeof import('@/server/mailer')>()), sendMail }))

const ORDER_ID = '11111111-1111-4111-8111-111111111111'
const order = {
  id: ORDER_ID,
  accessToken: 'a'.repeat(43),
  amountCents: 4_950_000,
  customerEmail: 'cliente@example.com',
  paymentStatus: 'approved',
  paidMpOrderId: 'ORD1001AAAAAA',
  linkEmailedAt: '2026-12-01T20:00:00Z',
}
const pay = (over: Partial<GatewayPayment> = {}): GatewayPayment => ({
  mpOrderId: 'ORD2002AAAAAA',
  operationId: '2002',
  status: 'approved',
  amountCents: 4_950_000,
  currencyId: 'ARS',
  externalReference: ORDER_ID,
  ...over,
})

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.stubEnv('OPERATOR_EMAIL', 'operador@example.com')
  getOrderById.mockResolvedValue(order)
  sendMail.mockResolvedValue('sent')
})
afterEach(() => vi.unstubAllEnvs())

describe('aviso al operador (doble cobro se resuelve a mano)', () => {
  it('un segundo pago aprobado le manda un mail con el pago a devolver', async () => {
    const { confirmGatewayPayment } = await import('./confirm')
    applyGatewayPayment.mockResolvedValue('double_charge')
    expect((await confirmGatewayPayment(pay())).outcome).toBe('double_charge')
    expect(sendMail).toHaveBeenCalledTimes(1)
    const mail = sendMail.mock.calls[0]![0] as { to: string; subject: string; text: string }
    expect(mail.to).toBe('operador@example.com')
    expect(mail.subject).toContain('ORD2002AAAAAA')
    expect(mail.text).toContain('Order que aprobó el pedido: ORD1001AAAAAA')
  })

  it('un pago aprobado con monto distinto también avisa; uno rechazado no', async () => {
    const { confirmGatewayPayment } = await import('./confirm')
    applyGatewayPayment.mockResolvedValue('amount_mismatch')
    await confirmGatewayPayment(pay({ amountCents: 100 }))
    expect(sendMail).toHaveBeenCalledTimes(1)
    sendMail.mockClear()
    await confirmGatewayPayment(pay({ status: 'rejected', amountCents: 100 }))
    expect(sendMail).not.toHaveBeenCalled()
  })

  it('sin OPERATOR_EMAIL no manda nada y lo deja en el log', async () => {
    const { confirmGatewayPayment } = await import('./confirm')
    vi.stubEnv('OPERATOR_EMAIL', '')
    applyGatewayPayment.mockResolvedValue('double_charge')
    await confirmGatewayPayment(pay())
    expect(sendMail).not.toHaveBeenCalled()
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('operator.alert_not_configured'))
  })

  it('el mail no se duplica si Mercado Pago reavisa (misma clave de idempotencia)', () => {
    const a = { kind: 'double_charge' as const, orderId: ORDER_ID, customerEmail: 'c@x.com', productName: 'Mi Doble Animado', mpOrderId: 'ORD2002AAAAAA', firstMpOrderId: 'ORD1001AAAAAA', amountCents: 4_950_000 }
    expect(operatorAlertMail('o@x.com', a).idempotencyKey).toBe(operatorAlertMail('o@x.com', a).idempotencyKey)
    expect(operatorAlertMail('o@x.com', a).text).toContain('$49.500')
  })
})

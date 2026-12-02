import { createHmac } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const getOrder = vi.fn()
const confirmGatewayPayment = vi.fn()

vi.mock('@/server/payments/gateway', async (orig) => ({
  ...(await orig<typeof import('@/server/payments/gateway')>()),
  getPaymentGateway: () => ({ name: 'mercadopago', getOrder, createCheckout: vi.fn() }),
}))
vi.mock('@/server/payments/confirm', () => ({ confirmGatewayPayment }))

const SECRET = 'secreto-webhook'
const MP_ID = 'ORD01KS5AJ6HTK2HRQ3XJ3C2JCKP9'

/** Aviso firmado como lo manda MP para orders: el manifiesto lleva el `data.id` en minúsculas. */
function signed(dataId: string, body: unknown = { type: 'order', action: 'order.processed', data: { id: dataId } }) {
  const ts = String(Date.now())
  const v1 = createHmac('sha256', SECRET).update(`id:${dataId.toLowerCase()};request-id:req-1;ts:${ts};`).digest('hex')
  return new Request(`https://x.app/api/webhooks/mercadopago?data.id=${dataId}&type=order`, {
    method: 'POST',
    headers: { 'x-signature': `ts=${ts},v1=${v1}`, 'x-request-id': 'req-1', 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

beforeEach(() => {
  vi.stubEnv('MP_WEBHOOK_SECRET', SECRET)
  vi.spyOn(console, 'info').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  vi.unstubAllEnvs()
  getOrder.mockReset()
  confirmGatewayPayment.mockReset()
})

describe('webhook de Mercado Pago (orders)', () => {
  it('sin firma válida: 401 y no consulta nada', async () => {
    const { POST } = await import('./route')
    const req = new Request(`https://x.app/api/webhooks/mercadopago?data.id=${MP_ID}&type=order`, {
      method: 'POST',
      body: JSON.stringify({ type: 'order', data: { id: MP_ID, status: 'processed' } }),
    })
    expect((await POST(req)).status).toBe(401)
    expect(getOrder).not.toHaveBeenCalled()
  })

  it('con firma válida usa lo que dice la API, no el cuerpo (id en mayúsculas para la API)', async () => {
    const { POST } = await import('./route')
    const fromApi = { mpOrderId: MP_ID, operationId: null, status: 'rejected', amountCents: 1, currencyId: 'ARS', externalReference: 'x' }
    getOrder.mockResolvedValue(fromApi)
    confirmGatewayPayment.mockResolvedValue({ outcome: 'noop', linkMailFailed: false })
    const res = await POST(signed(MP_ID.toLowerCase(), { type: 'order', data: { id: MP_ID.toLowerCase(), status: 'processed', total_amount: '49500.00' } }))
    expect(res.status).toBe(200)
    expect(getOrder).toHaveBeenCalledWith(MP_ID)
    expect(confirmGatewayPayment).toHaveBeenCalledWith(fromApi)
  })

  it('avisos de otro tipo o con un id que no es de order: 200 sin consultar', async () => {
    const { POST } = await import('./route')
    expect((await POST(signed('123456', { type: 'payment', data: { id: '123456' } }))).status).toBe(200)
    expect((await POST(signed('123456', { type: 'order', data: { id: '123456' } }))).status).toBe(200)
    expect(getOrder).not.toHaveBeenCalled()
  })

  it('si el mail con el link no salió: 500 para que MP reintente', async () => {
    const { POST } = await import('./route')
    getOrder.mockResolvedValue({ mpOrderId: MP_ID, operationId: '1', status: 'approved', amountCents: 1, currencyId: 'ARS', externalReference: 'x' })
    confirmGatewayPayment.mockResolvedValue({ outcome: 'approved', linkMailFailed: true })
    expect((await POST(signed(MP_ID))).status).toBe(500)
  })

  it('si Mercado Pago no responde: 500 para que reintente', async () => {
    const { POST } = await import('./route')
    const { PaymentGatewayError } = await import('@/server/payments/gateway')
    getOrder.mockRejectedValue(new PaymentGatewayError('HTTP 503'))
    expect((await POST(signed(MP_ID))).status).toBe(500)
  })

  it('una order que la API no conoce: 200 sin aplicar nada', async () => {
    const { POST } = await import('./route')
    getOrder.mockResolvedValue(null)
    expect((await POST(signed(MP_ID))).status).toBe(200)
    expect(confirmGatewayPayment).not.toHaveBeenCalled()
  })
})

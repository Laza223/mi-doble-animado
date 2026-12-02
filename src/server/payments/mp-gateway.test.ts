import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PaymentGateway } from './gateway'

const TOKEN = 'APP_USR-token-secreto'
const TOKEN_PEDIDO = 'a'.repeat(43)
const REF = '11111111-1111-4111-8111-111111111111'
const MP_ID = 'ORDTST01KS5AJ6HTK2HRQ3XJ3C2JCKP9'
const input = {
  externalReference: REF,
  orderToken: TOKEN_PEDIDO,
  title: 'Un video',
  description: 'Kit',
  payerEmail: 'ana@example.com',
  amountCents: 1_234_500,
  idempotencyKey: `${REF}:1`,
}
const created = { id: MP_ID, status: 'created', checkout_url: 'https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=1' }
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
const reply = (body: unknown, status = 200) => fetchMock.mockImplementation(async () => json(body, status))

let fetchMock: ReturnType<typeof vi.fn>
let make: (appUrl: string) => PaymentGateway

beforeEach(async () => {
  vi.resetModules() // el circuit breaker es estado de módulo
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
  const mod = await import('./mp-gateway')
  make = (appUrl) => mod.createMercadoPagoGateway({ accessToken: TOKEN, appUrl })
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

const lastCall = () => {
  const [url, init] = fetchMock.mock.calls.at(-1) as [string, RequestInit]
  return { url, init, body: init.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : undefined }
}

describe('createCheckout (POST /v1/orders)', () => {
  it('arma la order de Checkout Pro con montos en string, mail del pagador y vuelta a la descarga', async () => {
    reply(created, 201)
    const result = await make('https://midoble.example.com').createCheckout(input)
    expect(result).toMatchObject({ mpOrderId: MP_ID, checkoutUrl: created.checkout_url })
    const expires = result.expiresAt.getTime() - Date.now()
    expect(expires).toBeGreaterThan(55 * 60_000)
    expect(expires).toBeLessThanOrEqual(60 * 60_000)

    const { url, init, body } = lastCall()
    expect(url).toBe('https://api.mercadopago.com/v1/orders')
    expect(init.method).toBe('POST')
    const headers = init.headers as Record<string, string>
    expect(headers.Authorization).toBe(`Bearer ${TOKEN}`)
    expect(headers['X-Idempotency-Key']).toBe(input.idempotencyKey)
    expect(init.signal).toBeInstanceOf(AbortSignal)
    const back = `https://midoble.example.com/descarga/${TOKEN_PEDIDO}`
    expect(body).toEqual({
      type: 'online',
      processing_mode: 'manual',
      total_amount: '12345.00',
      external_reference: REF,
      description: 'Kit',
      payer: { email: 'ana@example.com' },
      items: [{ title: 'Un video', description: 'Kit', category_id: 'virtual_goods', external_code: 'mi-doble-animado', quantity: 1, unit_price: '12345.00' }],
      expiration_time: 'PT60M',
      config: {
        statement_descriptor: 'MIDOBLE',
        payment_method: { not_allowed_types: ['ticket', 'atm', 'bank_transfer'] },
        online: { success_url: back, failure_url: back, pending_url: back, auto_return: 'approved' },
      },
    })
  })

  it('con APP_URL local o sin https no manda URLs de vuelta (MP las rechaza)', async () => {
    for (const app of ['http://127.0.0.1:3200', 'https://localhost:3200', 'http://midoble.example.com']) {
      reply(created, 201)
      await make(app).createCheckout(input)
      expect((lastCall().body!.config as Record<string, unknown>).online).toBeUndefined()
    }
  })

  it('rechaza un checkout_url de otro host o sin https', async () => {
    for (const checkout_url of ['https://evil.example.com/pay', 'https://mercadopago.com.evil.com/x', 'http://www.mercadopago.com/x', 'no es url']) {
      reply({ ...created, checkout_url }, 201)
      await expect(make('https://midoble.example.com').createCheckout(input)).rejects.toThrow(/checkout_url/)
    }
  })

  it('un 400 de MP o una respuesta sin id es PaymentGatewayError y el mensaje no lleva el token', async () => {
    const cases: [unknown, number][] = [
      [{ message: 'bad' }, 400],
      [{ checkout_url: created.checkout_url }, 201],
    ]
    for (const [body, status] of cases) {
      reply(body, status)
      const err = await make('https://midoble.example.com').createCheckout(input).catch((e: unknown) => e)
      expect((err as Error).constructor.name).toBe('PaymentGatewayError')
      expect((err as Error).message).not.toContain(TOKEN)
    }
  })
})

describe('getOrder (GET /v1/orders/{id})', () => {
  const paid = {
    id: MP_ID,
    status: 'processed',
    status_detail: 'accredited',
    total_amount: '12345.50',
    currency: 'ARS',
    external_reference: REF,
    transactions: { payments: [{ id: 'PAY01', amount: '12345.50', status: 'processed', reference: { id: '183961436800' } }] },
  }

  it('lee la order, pasa el total a centavos y toma el número de operación', async () => {
    reply(paid)
    expect(await make('https://x.app').getOrder(MP_ID)).toEqual({
      mpOrderId: MP_ID,
      operationId: '183961436800',
      status: 'approved',
      amountCents: 1_234_550,
      currencyId: 'ARS',
      externalReference: REF,
    })
    expect(lastCall().url).toBe(`https://api.mercadopago.com/v1/orders/${MP_ID}`)
  })

  it('404 es null; un id que no es de order es null sin llamar', async () => {
    reply({ message: 'not found' }, 404)
    expect(await make('https://x.app').getOrder(MP_ID)).toBeNull()
    fetchMock.mockClear()
    for (const id of ['123', '../x', '', 'ord01kabc', `ORD${'A'.repeat(70)}`, 'ORD1/../x']) {
      expect(await make('https://x.app').getOrder(id)).toBeNull()
    }
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('mapea los estados de la order y degrada lo desconocido a pending', async () => {
    const cases: [string, string, string][] = [
      ['processed', 'accredited', 'approved'],
      ['processed', 'partially_refunded', 'approved'],
      ['processed', 'otra_cosa', 'pending'],
      ['created', 'created', 'pending'],
      ['processing', 'in_process', 'pending'],
      ['action_required', 'waiting_payment', 'pending'],
      ['failed', 'failed', 'rejected'],
      ['canceled', 'expired', 'cancelled'],
      ['refunded', 'refunded', 'refunded'],
      ['charged_back', 'settled', 'charged_back'],
      ['algo_nuevo', 'x', 'pending'],
    ]
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    for (const [status, status_detail, ours] of cases) {
      reply({ ...paid, status, status_detail })
      expect((await make('https://x.app').getOrder(MP_ID))?.status).toBe(ours)
    }
    expect(warn).toHaveBeenCalledTimes(1) // solo el desconocido
    warn.mockRestore()
  })

  it('monto ilegible = -1; moneda, referencia y operación faltantes = vacío', async () => {
    for (const total_amount of [undefined, 'abc', '1e9', '-5']) {
      reply({ id: MP_ID, status: 'processed', status_detail: 'accredited', total_amount })
      expect(await make('https://x.app').getOrder(MP_ID)).toMatchObject({ amountCents: -1, currencyId: '', externalReference: '', operationId: null })
    }
  })

  it('una respuesta 200 que no es una order es PaymentGatewayError', async () => {
    reply({ algo: 'raro' })
    await expect(make('https://x.app').getOrder(MP_ID)).rejects.toThrow(/respuesta inesperada/)
  })

  it('un timeout es PaymentGatewayError', async () => {
    fetchMock.mockRejectedValue(new DOMException('timeout', 'TimeoutError'))
    const err = await make('https://x.app').getOrder(MP_ID).catch((e: unknown) => e)
    expect((err as Error).constructor.name).toBe('PaymentGatewayError')
    expect((err as Error).message).not.toContain(TOKEN)
  })
})

describe('circuit breaker', () => {
  it('5 fallas seguidas abren el circuito: la 6.ª no llama a fetch; a los 30 s deja pasar una de prueba', async () => {
    vi.useFakeTimers()
    reply({}, 503)
    const gw = make('https://x.app')
    for (let i = 0; i < 5; i++) await expect(gw.getOrder(MP_ID)).rejects.toThrow(/HTTP 503/)
    expect(fetchMock).toHaveBeenCalledTimes(5)
    await expect(gw.getOrder(MP_ID)).rejects.toThrow(/circuito abierto/)
    expect(fetchMock).toHaveBeenCalledTimes(5)

    vi.advanceTimersByTime(30_000)
    reply({ id: MP_ID, status: 'created' })
    expect((await gw.getOrder(MP_ID))?.status).toBe('pending')
    expect(fetchMock).toHaveBeenCalledTimes(6)
    await gw.getOrder(MP_ID) // cerró de nuevo
    expect(fetchMock).toHaveBeenCalledTimes(7)
  })

  it('un 404 o un éxito cortan la racha', async () => {
    const gw = make('https://x.app')
    reply({}, 500)
    for (let i = 0; i < 4; i++) await expect(gw.getOrder(MP_ID)).rejects.toThrow()
    reply({}, 404)
    await gw.getOrder(MP_ID)
    reply({}, 500)
    for (let i = 0; i < 4; i++) await expect(gw.getOrder(MP_ID)).rejects.toThrow(/HTTP 500/)
  })
})

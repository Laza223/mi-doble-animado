import { beforeEach, describe, expect, it, vi } from 'vitest'
import { applyGatewayPayment, type OrderPaymentRow, type OrderPaymentStore } from './apply-payment'
import { fakeOrderId, parseFakeOrderId } from './fake-gateway'
import type { GatewayPayment } from './gateway'

const ORDER = '11111111-1111-4111-8111-111111111111'

/** Store en memoria con la misma semántica condicional que los updates reales de `orders-store`. */
function memoryStore(initial: Partial<OrderPaymentRow> = {}) {
  const rows = new Map<string, OrderPaymentRow>([
    [ORDER, { id: ORDER, amountCents: 4_950_000, paymentStatus: 'pending', paidMpOrderId: null, currentMpOrderId: 'ORD1001AAAAAA', ...initial }],
  ])
  const store: OrderPaymentStore = {
    async findForPayment(id) {
      const r = rows.get(id)
      return r ? { ...r } : null
    },
    async markApproved(id, mp) {
      const r = rows.get(id)
      if (!r || !['pending', 'rejected'].includes(r.paymentStatus) || r.paidMpOrderId !== null) return false
      rows.set(id, { ...r, paymentStatus: 'approved', paidMpOrderId: mp })
      return true
    },
    async markRejected(id) {
      const r = rows.get(id)
      if (!r || r.paymentStatus !== 'pending') return false
      rows.set(id, { ...r, paymentStatus: 'rejected' })
      return true
    },
    async markReversed(id, mp, status) {
      const r = rows.get(id)
      if (!r || r.paymentStatus !== 'approved' || r.paidMpOrderId !== mp) return false
      rows.set(id, { ...r, paymentStatus: status })
      return true
    },
  }
  return { store, row: () => rows.get(ORDER)! }
}

const pay = (over: Partial<GatewayPayment> = {}): GatewayPayment => ({
  mpOrderId: 'ORD1001AAAAAA',
  operationId: '1001',
  status: 'approved',
  amountCents: 4_950_000,
  currencyId: 'ARS',
  externalReference: ORDER,
  ...over,
})

beforeEach(() => {
  vi.spyOn(console, 'info').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('applyGatewayPayment', () => {
  it('aprueba un pedido pendiente con el monto del catálogo', async () => {
    const { store, row } = memoryStore()
    expect(await applyGatewayPayment(store, pay())).toBe('approved')
    expect(row()).toMatchObject({ paymentStatus: 'approved', paidMpOrderId: 'ORD1001AAAAAA' })
  })

  it('es idempotente: el mismo aviso dos veces aprueba una sola vez', async () => {
    const { store } = memoryStore()
    expect(await applyGatewayPayment(store, pay())).toBe('approved')
    expect(await applyGatewayPayment(store, pay())).toBe('noop')
  })

  it('dos avisos a la vez: solo uno gana', async () => {
    const { store } = memoryStore()
    const results = await Promise.all([applyGatewayPayment(store, pay()), applyGatewayPayment(store, pay())])
    expect(results.filter((r) => r === 'approved')).toHaveLength(1)
  })

  it('no aprueba si el monto no es el del catálogo o la moneda no es ARS', async () => {
    for (const p of [pay({ amountCents: 100 }), pay({ amountCents: 2_000_000 }), pay({ currencyId: 'USD' }), pay({ amountCents: -1 })]) {
      const { store, row } = memoryStore()
      expect(await applyGatewayPayment(store, p)).toBe('amount_mismatch')
      expect(row().paymentStatus).toBe('pending')
    }
  })

  it('respeta el precio con el que se creó el pedido aunque el catálogo haya cambiado', async () => {
    const { store, row } = memoryStore({ amountCents: 4_500_000 })
    expect(await applyGatewayPayment(store, pay())).toBe('amount_mismatch')
    expect(await applyGatewayPayment(store, pay({ amountCents: 4_500_000 }))).toBe('approved')
    expect(row().paymentStatus).toBe('approved')
  })

  it('referencia desconocida o mal formada', async () => {
    const { store } = memoryStore()
    expect(await applyGatewayPayment(store, pay({ externalReference: '22222222-2222-4222-8222-222222222222' }))).toBe('unknown_reference')
    expect(await applyGatewayPayment(store, pay({ externalReference: "x' or 1=1" }))).toBe('unknown_reference')
  })

  it('pendiente no cambia nada', async () => {
    const { store, row } = memoryStore()
    expect(await applyGatewayPayment(store, pay({ status: 'pending' }))).toBe('noop')
    expect(row().paymentStatus).toBe('pending')
  })

  it('rechazado marca el pedido, y un pago aprobado después lo aprueba igual', async () => {
    const { store, row } = memoryStore({ currentMpOrderId: 'ORD1000AAAAAA' })
    expect(await applyGatewayPayment(store, pay({ status: 'rejected', mpOrderId: 'ORD1000AAAAAA' }))).toBe('status_updated')
    expect(row().paymentStatus).toBe('rejected')
    expect(await applyGatewayPayment(store, pay())).toBe('approved')
    expect(row().paymentStatus).toBe('approved')
  })

  it('el rechazo tardío de un link viejo no marca un pedido que ya tiene otro link abierto', async () => {
    const { store, row } = memoryStore({ currentMpOrderId: 'ORD2002AAAAAA' })
    expect(await applyGatewayPayment(store, pay({ status: 'cancelled', mpOrderId: 'ORD1000AAAAAA' }))).toBe('noop')
    expect(row().paymentStatus).toBe('pending')
  })

  it('un rechazo que llega tarde no pisa un pedido aprobado', async () => {
    const { store, row } = memoryStore({ paymentStatus: 'approved', paidMpOrderId: 'ORD1001AAAAAA' })
    expect(await applyGatewayPayment(store, pay({ status: 'rejected', mpOrderId: 'ORD1000AAAAAA' }))).toBe('noop')
    expect(row().paymentStatus).toBe('approved')
  })

  it('un segundo pago aprobado distinto es doble cobro y no toca la fila', async () => {
    const { store, row } = memoryStore({ paymentStatus: 'approved', paidMpOrderId: 'ORD1001AAAAAA' })
    expect(await applyGatewayPayment(store, pay({ mpOrderId: 'ORD2002AAAAAA' }))).toBe('double_charge')
    expect(row().paidMpOrderId).toBe('ORD1001AAAAAA')
  })

  it('devolución o contracargo del pago que aprobó el pedido lo desactiva; de otro pago, no', async () => {
    const a = memoryStore({ paymentStatus: 'approved', paidMpOrderId: 'ORD1001AAAAAA' })
    expect(await applyGatewayPayment(a.store, pay({ status: 'charged_back', mpOrderId: 'ORD9999AAAAAA' }))).toBe('noop')
    expect(await applyGatewayPayment(a.store, pay({ status: 'charged_back' }))).toBe('status_updated')
    expect(a.row().paymentStatus).toBe('charged_back')
    // Una vez desactivado, ni el mismo aprobado ni otro lo reactivan.
    expect(await applyGatewayPayment(a.store, pay())).toBe('noop')

    const b = memoryStore({ paymentStatus: 'approved', paidMpOrderId: 'ORD1001AAAAAA' })
    expect(await applyGatewayPayment(b.store, pay({ status: 'refunded' }))).toBe('status_updated')
    expect(b.row().paymentStatus).toBe('refunded')
  })
})

describe('gateway falso', () => {
  it('el id lleva resultado, monto y referencia', () => {
    const id = fakeOrderId('approved', 4_950_000, ORDER.toUpperCase())
    expect(parseFakeOrderId(id)).toEqual({
      mpOrderId: fakeOrderId('created', 4_950_000, ORDER),
      operationId: id,
      status: 'approved',
      amountCents: 4_950_000,
      currencyId: 'ARS',
      externalReference: ORDER,
    })
    expect(parseFakeOrderId(fakeOrderId('rejected', 1, ORDER))?.status).toBe('rejected')
    expect(parseFakeOrderId(fakeOrderId('created', 1, ORDER))).toMatchObject({ status: 'pending', operationId: null })
  })

  it('ignora ids que no son suyos', () => {
    for (const id of ['123', 'FAKE-APPROVED-1-no-uuid', `FAKE-OTHER-1-${ORDER}`, `x${fakeOrderId('approved', 1, ORDER)}`]) {
      expect(parseFakeOrderId(id)).toBeNull()
    }
  })
})

import { logger } from '@/server/logger'
import type { GatewayPayment } from './gateway'

// Aplica un pago, TAL COMO LO INFORMA LA API DE MERCADO PAGO, al pedido. Copiado de reel-al-toque
// (src/server/payments/apply-payment.ts): aprobar el pedido es lo que abre la descarga.
//
// Idempotente y seguro ante carreras sin transacciones largas: cada cambio es UN update condicional
// (`where payment_status = ...`), así dos avisos a la vez aprueban una sola vez y solo uno "gana".

export type ApplyOutcome = 'approved' | 'status_updated' | 'noop' | 'unknown_reference' | 'amount_mismatch' | 'double_charge'

export type OrderPaymentStatus = 'pending' | 'approved' | 'rejected' | 'refunded' | 'charged_back'

export type OrderPaymentRow = {
  id: string
  /** Lo que se le cobró al crear el pedido (lo escribe solo el servidor: lanzamiento o regular). */
  amountCents: number
  paymentStatus: OrderPaymentStatus
  /** La order de Mercado Pago que aprobó el pedido. */
  paidMpOrderId: string | null
  /** La order de Mercado Pago del link de pago vigente. */
  currentMpOrderId: string | null
}

/** Lo que `applyGatewayPayment` necesita de la base. Implementación real: `ordersPaymentStore` en `orders.ts`; en tests, en memoria. */
export type OrderPaymentStore = {
  findForPayment(orderId: string): Promise<OrderPaymentRow | null>
  /** `pending|rejected` → `approved` con esa order de MP. `true` si esta llamada hizo el cambio. */
  markApproved(orderId: string, mpOrderId: string, operationId: string | null): Promise<boolean>
  /** `pending` → `rejected`. */
  markRejected(orderId: string): Promise<boolean>
  /** `approved` (con esa misma order de MP) → `refunded|charged_back`. */
  markReversed(orderId: string, mpOrderId: string, status: 'refunded' | 'charged_back'): Promise<boolean>
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

export async function applyGatewayPayment(store: OrderPaymentStore, info: GatewayPayment): Promise<ApplyOutcome> {
  const reference = info.externalReference.toLowerCase()
  const log = { orderId: reference, mpOrderId: info.mpOrderId }
  if (!UUID_RE.test(reference)) {
    logger.warn('payment.unknown_reference', log)
    return 'unknown_reference'
  }
  const order = await store.findForPayment(reference)
  if (!order) {
    logger.warn('payment.unknown_reference', log)
    return 'unknown_reference'
  }

  switch (info.status) {
    case 'pending':
      return 'noop'

    case 'rejected':
    case 'cancelled':
      if (order.paymentStatus !== 'pending') return 'noop'
      // Solo el link vigente: el rechazo tardío de un link viejo no marca un pedido que ya tiene otro abierto.
      if (order.currentMpOrderId !== null && order.currentMpOrderId !== info.mpOrderId) return 'noop'
      return (await store.markRejected(order.id)) ? 'status_updated' : 'noop'

    case 'refunded':
    case 'charged_back': {
      if (order.paymentStatus !== 'approved' || order.paidMpOrderId !== info.mpOrderId) return 'noop'
      const changed = await store.markReversed(order.id, info.mpOrderId, info.status)
      // Se resuelve a mano (sin devoluciones automáticas): queda el registro y el log.
      if (changed) logger.error('payment.reversed', { ...log, status: info.status })
      return changed ? 'status_updated' : 'noop'
    }

    case 'approved':
      break
  }

  if (order.paymentStatus === 'approved') {
    if (order.paidMpOrderId === info.mpOrderId) return 'noop'
    logger.error('payment.double_charge', { ...log, firstMpOrderId: order.paidMpOrderId })
    return 'double_charge'
  }
  if (order.paymentStatus === 'refunded' || order.paymentStatus === 'charged_back') return 'noop'

  // El monto se compara contra lo que se le cobró al crear el pedido (lo fija el servidor):
  // si el precio pasa de lanzamiento a regular con un link de pago abierto, el que pagó el precio viejo igual entra.
  const expected = order.amountCents
  if (info.currencyId !== 'ARS' || info.amountCents !== expected) {
    logger.error('payment.amount_mismatch', { ...log, currencyId: info.currencyId, amountCents: info.amountCents, expectedCents: expected })
    return 'amount_mismatch'
  }

  if (await store.markApproved(order.id, info.mpOrderId, info.operationId)) {
    logger.info('payment.approved', log)
    return 'approved'
  }
  // Otro aviso ganó la carrera: si fue con este mismo pago no hay nada que hacer.
  const now = await store.findForPayment(order.id)
  if (now?.paymentStatus === 'approved' && now.paidMpOrderId !== info.mpOrderId) {
    logger.error('payment.double_charge', { ...log, firstMpOrderId: now.paidMpOrderId })
    return 'double_charge'
  }
  return 'noop'
}

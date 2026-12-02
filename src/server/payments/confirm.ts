import { PRODUCT_NAME } from '@/lib/products'
import { logger } from '@/server/logger'
import { downloadLinkMail, operatorAlertMail, sendMail } from '@/server/mailer'
import { getOrderById, markLinkEmailed, ordersPaymentStore, type Order } from '@/server/orders'
import { applyGatewayPayment, type ApplyOutcome } from './apply-payment'
import { getPaymentGateway, PaymentGatewayError, resolveAppUrl, type GatewayPayment, type PaymentGateway } from './gateway'

// Los dos caminos que confirman un pago — el webhook y la página de descarga — terminan acá.
// Ninguno confía en lo que trae el request: siempre se lee el pago de la API del proveedor.

export type ConfirmResult = {
  outcome: ApplyOutcome
  /** `true` si el pedido está aprobado y el mail con el link no pudo salir: el webhook responde 500 para que MP reintente. */
  linkMailFailed: boolean
}

/**
 * Aplica el pago y se asegura de que el mail con el link haya salido. El mail se intenta también cuando el pago
 * ya estaba aplicado (`noop` con el mismo pago aprobado): así un reintento del webhook reenvía un mail que falló.
 */
export async function confirmGatewayPayment(info: GatewayPayment): Promise<ConfirmResult> {
  const outcome = await applyGatewayPayment(ordersPaymentStore, info)
  // Lo que se resuelve a mano (decisión de Lazar, 2026-12-01): se le avisa por mail además del log.
  if (outcome === 'double_charge' || outcome === 'amount_mismatch') await alertOperator(outcome, info)
  const approvedNow = outcome === 'approved' || (outcome === 'noop' && info.status === 'approved')
  if (!approvedNow) return { outcome, linkMailFailed: false }
  const mail = await sendOrderLink(info.externalReference.toLowerCase(), info.mpOrderId)
  return { outcome, linkMailFailed: mail === 'failed' }
}

async function sendOrderLink(orderId: string, mpOrderId: string): Promise<'sent' | 'skipped' | 'failed'> {
  try {
    const order = await getOrderById(orderId)
    // Solo el pedido aprobado por ESTE cobro, y una sola vez (el comprobante es `link_emailed_at`).
    if (!order || order.paymentStatus !== 'approved' || order.paidMpOrderId !== mpOrderId || order.linkEmailedAt) return 'skipped'
    const link = `${resolveAppUrl()}/descarga/${order.accessToken}`
    const result = await sendMail(downloadLinkMail({ to: order.customerEmail, orderId: order.id, link }))
    // Comprobante solo si salió de verdad (en desarrollo se muestra en la consola y no cuenta).
    if (result === 'sent') await markLinkEmailed(order.id)
    if (result === 'failed') {
      logger.error('order.link_mail_failed', { orderId: order.id })
      return 'failed'
    }
    return 'sent'
  } catch (err) {
    logger.error('order.link_mail_failed', { orderId, error: err instanceof Error ? err.message.slice(0, 200) : 'error' })
    return 'failed'
  }
}

async function alertOperator(kind: 'double_charge' | 'amount_mismatch', info: GatewayPayment): Promise<void> {
  // Solo pagos aprobados: un rechazo o un pendiente con monto raro no movió plata.
  if (info.status !== 'approved') return
  const to = process.env.OPERATOR_EMAIL?.trim()
  try {
    const order = await getOrderById(info.externalReference.toLowerCase())
    if (!order) return
    if (!to) {
      logger.error('operator.alert_not_configured', { kind, orderId: order.id, mpOrderId: info.mpOrderId })
      return
    }
    await sendMail(
      operatorAlertMail(to, {
        kind,
        orderId: order.id,
        customerEmail: order.customerEmail,
        productName: PRODUCT_NAME,
        mpOrderId: info.mpOrderId,
        firstMpOrderId: order.paidMpOrderId,
        amountCents: info.amountCents,
      }),
    )
  } catch (err) {
    logger.error('operator.alert_failed', { kind, mpOrderId: info.mpOrderId, error: err instanceof Error ? err.message.slice(0, 200) : 'error' })
  }
}

/** Ids de order que se aceptan como pista: los de Mercado Pago y, en desarrollo, los del gateway falso. */
const ORDER_HINT_RE = /^(ORD[A-Z0-9]{8,60}|FAKE-[A-Z]+-\d{1,12}-[0-9a-f-]{36})$/

/**
 * Reconciliación al abrir la página de descarga (cubre el webhook que no llegó, y el local, donde no hay webhook).
 * Se lee de la API la order de MP del link vigente. `orderIdHint` (lo que trae la vuelta, si trae algo) se usa SOLO
 * como otro id a consultar, y la order que devuelve la API tiene que ser de este pedido.
 * Devuelve `false` si no se pudo confirmar contra el proveedor.
 */
export async function syncOrderPayment(order: Order, orderIdHint: string | undefined, gateway: PaymentGateway = getPaymentGateway()): Promise<boolean> {
  if (order.paymentStatus === 'approved' || order.paymentStatus === 'refunded' || order.paymentStatus === 'charged_back') return true
  const ids = [orderIdHint && ORDER_HINT_RE.test(orderIdHint) ? orderIdHint : null, order.mpOrderId].filter(
    (id, i, all): id is string => typeof id === 'string' && all.indexOf(id) === i,
  )
  try {
    for (const id of ids) {
      const info = await gateway.getOrder(id)
      if (!info || info.externalReference.toLowerCase() !== order.id) continue
      await confirmGatewayPayment(info)
      if (info.status === 'approved') return true
    }
    return true
  } catch (err) {
    // Cualquier falla (proveedor o base) deja la página en "estamos confirmando"; recargar vuelve a intentar.
    logger.warn('order.sync_failed', {
      orderId: order.id,
      error: err instanceof PaymentGatewayError ? err.message : err instanceof Error ? err.message.slice(0, 200) : 'error',
    })
    return false
  }
}

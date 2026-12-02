import { PRODUCT_DESCRIPTION, PRODUCT_NAME } from '@/lib/products'
import { logger } from '@/server/logger'
import { getOrderById, setCheckout, type Order } from '@/server/orders'
import { syncOrderPayment } from './confirm'
import { CHECKOUT_REUSE_MARGIN_MS } from './constants'
import { getPaymentGateway, PaymentGatewayError, type PaymentGateway } from './gateway'

// Abrir el cobro de un pedido sin dar pie a un segundo pago (copiado de reel-al-toque; decisión de Lazar, 2026-12-01: "bloquear el 2.º pago"):
// 1. Si el pedido ya tiene un link de pago, primero se le pregunta a Mercado Pago si hay un pago aprobado.
//    Si lo hay, no se abre nada: el cliente va a su descarga. Si MP no contesta, tampoco se abre (mejor esperar que cobrar dos veces).
// 2. Si el link abierto todavía vale, se reusa: nunca hay dos links de pago vivos para el mismo pedido.
// 3. Recién si no hay link (o venció) se crea uno nuevo.

export type CheckoutTarget = { kind: 'checkout'; url: string } | { kind: 'order' }

export async function openCheckout(order: Order, gateway: PaymentGateway = getPaymentGateway(), now: number = Date.now()): Promise<CheckoutTarget> {
  if (order.paymentStatus !== 'pending' && order.paymentStatus !== 'rejected') return { kind: 'order' }

  let current = order
  if (order.checkoutUrl) {
    const reachable = await syncOrderPayment(order, undefined, gateway)
    if (!reachable) throw new PaymentGatewayError('No se pudo confirmar con Mercado Pago si ya hay un pago')
    current = (await getOrderById(order.id)) ?? order
    if (current.paymentStatus !== 'pending' && current.paymentStatus !== 'rejected') return { kind: 'order' }

    // Un link cuyo cobro ya falló no se reusa: la order de MP quedó cerrada y hace falta otra.
    const expires = current.checkoutExpiresAt ? Date.parse(current.checkoutExpiresAt) : 0
    if (current.paymentStatus === 'pending' && current.checkoutUrl && expires - now > CHECKOUT_REUSE_MARGIN_MS) {
      logger.info('checkout.reused', { orderId: order.id })
      return { kind: 'checkout', url: current.checkoutUrl }
    }
  }

  const checkout = await gateway.createCheckout({
    externalReference: current.id,
    orderToken: current.accessToken,
    title: PRODUCT_NAME,
    description: PRODUCT_DESCRIPTION,
    payerEmail: current.customerEmail,
    // El precio con el que se creó el pedido, no el de hoy.
    amountCents: current.amountCents,
    // Una por link: el mismo pedido puede necesitar otro link cuando el anterior vence.
    idempotencyKey: `${current.id}:${now}`,
  })
  await setCheckout(current.id, checkout)
  return { kind: 'checkout', url: checkout.checkoutUrl }
}

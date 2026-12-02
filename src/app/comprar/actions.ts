'use server'

import { redirect } from 'next/navigation'
import { parseEmail } from '@/lib/email'
import { isSalesOpen } from '@/lib/site'
import { parseSource } from '@/lib/source'
import { logger } from '@/server/logger'
import { createOrder } from '@/server/orders'
import { openCheckout } from '@/server/payments/checkout'
import { PaymentGatewayError } from '@/server/payments/gateway'

export type CheckoutState = { error?: string; email?: string }

/**
 * Crea el pedido (pendiente) y la order de Checkout Pro, y manda a pagar.
 * Acá nunca se aprueba nada: eso pasa solo al leer el pago de la API de Mercado Pago.
 */
export async function startCheckout(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  // Con el botón apagado no se puede comprar aunque alguien arme el pedido a mano.
  if (!isSalesOpen()) return { error: 'Todavía no está a la venta.' }

  const rawEmail = formData.get('email')
  const email = parseEmail(rawEmail)
  if (!email) return { error: 'Revisá tu mail: ahí te mando la descarga.', email: typeof rawEmail === 'string' ? rawEmail.slice(0, 254) : '' }

  let checkoutUrl: string
  try {
    // Primero la fila: así un pago nunca puede llegar antes que su pedido.
    const order = await createOrder({ email, source: parseSource(formData.get('de')) })
    const target = await openCheckout(order)
    if (target.kind !== 'checkout') throw new Error('Pedido nuevo sin cobro abierto')
    checkoutUrl = target.url
  } catch (err) {
    logger.error('checkout.failed', { error: err instanceof PaymentGatewayError ? err.message : err instanceof Error ? err.name : 'error' })
    return { error: 'No pudimos abrir el pago. Probá de nuevo en un rato.', email }
  }
  redirect(checkoutUrl)
}

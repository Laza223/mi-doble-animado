'use server'

import { redirect } from 'next/navigation'
import { isKitFile, recordDownload, signedKitUrl } from '@/server/kit'
import { logger } from '@/server/logger'
import { getOrderByToken, ORDER_TOKEN_RE } from '@/server/orders'
import { openCheckout } from '@/server/payments/checkout'
import { PaymentGatewayError } from '@/server/payments/gateway'

/**
 * Entrega un archivo del kit. No confía en lo que vio la página: vuelve a leer el pedido y solo con el
 * pago aprobado anota la descarga (comprobante con fecha) y redirige a un link firmado de un minuto.
 */
export async function downloadKitFile(token: string, file: string): Promise<void> {
  // La acción se puede invocar con cualquier texto: un token mal formado no llega a armar ninguna ruta.
  if (typeof token !== 'string' || !ORDER_TOKEN_RE.test(token)) redirect('/')
  const page = `/descarga/${token}`
  if (!isKitFile(file)) redirect(page)
  const order = await getOrderByToken(token)
  if (!order || order.paymentStatus !== 'approved') redirect(page)

  let url: string | null
  try {
    url = await signedKitUrl(file)
    // Se anota solo lo que se entrega de verdad: sin link no hay descarga que registrar.
    if (url) await recordDownload(order.id, file)
  } catch (err) {
    logger.error('download.failed', { orderId: order.id, file, error: err instanceof Error ? err.message.slice(0, 200) : 'error' })
    url = null
  }
  if (!url) {
    logger.error('download.unavailable', { orderId: order.id, file })
    redirect(`${page}?error=descarga`)
  }
  logger.info('download.issued', { orderId: order.id, file })
  redirect(url)
}

/** Reintento de pago desde la página de descarga (pago rechazado o todavía sin pagar). */
export async function retryPayment(token: string): Promise<void> {
  if (typeof token !== 'string' || !ORDER_TOKEN_RE.test(token)) redirect('/')
  const page = `/descarga/${token}`
  const order = await getOrderByToken(token)
  if (!order) redirect('/')
  let target: string
  try {
    const result = await openCheckout(order)
    target = result.kind === 'checkout' ? result.url : page
  } catch (err) {
    logger.error('checkout.retry_failed', { orderId: order.id, error: err instanceof PaymentGatewayError ? err.message : err instanceof Error ? err.name : 'error' })
    target = `${page}?error=pago`
  }
  redirect(target)
}

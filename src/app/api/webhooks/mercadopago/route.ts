import { logger } from '@/server/logger'
import { confirmGatewayPayment } from '@/server/payments/confirm'
import { getPaymentGateway, PaymentGatewayError } from '@/server/payments/gateway'
import { MP_ORDER_ID_RE } from '@/server/payments/mp-gateway'
import { verifyMpSignature } from '@/server/payments/signature'

// Webhook de Mercado Pago (evento "Order (Mercado Pago)", `type: 'order'`). Del aviso se usa SOLO el id de la
// order, y solo si la firma es válida; el estado y el monto se leen siempre de la API (`getOrder`). Responde 200 a lo que no hay que
// reintentar y 500 cuando MP no respondió, para que vuelva a avisar.

export async function POST(request: Request): Promise<Response> {
  const url = new URL(request.url)
  let body: unknown = null
  try {
    body = await request.json()
  } catch {
    /* sin cuerpo: alcanzan los parámetros de la URL */
  }
  const bodyData = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {}
  const nested = typeof bodyData.data === 'object' && bodyData.data !== null ? (bodyData.data as Record<string, unknown>) : {}
  const type = url.searchParams.get('type') ?? (typeof bodyData.type === 'string' ? bodyData.type : null)
  const rawId = url.searchParams.get('data.id') ?? (typeof nested.id === 'string' ? nested.id : null)
  // La firma se calcula con el `data.id` en minúsculas (así lo documenta MP para las orders); la API usa mayúsculas.
  const dataId = rawId ? rawId.toLowerCase() : null
  const orderId = rawId ? rawId.toUpperCase() : null

  const valid = verifyMpSignature({
    xSignature: request.headers.get('x-signature'),
    xRequestId: request.headers.get('x-request-id'),
    dataId,
    secret: process.env.MP_WEBHOOK_SECRET,
  })
  if (!valid) {
    logger.warn('webhook.bad_signature', { type: type?.slice(0, 32) })
    return new Response(null, { status: 401 })
  }
  if (type !== 'order' || !orderId || !MP_ORDER_ID_RE.test(orderId)) return new Response(null, { status: 200 })

  try {
    const gateway = getPaymentGateway()
    if (gateway.name !== 'mercadopago') return new Response(null, { status: 200 })
    const mpOrder = await gateway.getOrder(orderId)
    if (!mpOrder) return new Response(null, { status: 200 })
    const { outcome, linkMailFailed } = await confirmGatewayPayment(mpOrder)
    logger.info('webhook.processed', { mpOrderId: orderId, outcome, linkMailFailed })
    // Si el mail con el link no salió, 500: MP reintenta el aviso y `confirmGatewayPayment` reintenta el mail.
    return new Response(null, { status: linkMailFailed ? 500 : 200 })
  } catch (err) {
    logger.error('webhook.failed', { mpOrderId: orderId, error: err instanceof PaymentGatewayError ? err.message : err instanceof Error ? err.name : 'error' })
    return new Response(null, { status: 500 })
  }
}

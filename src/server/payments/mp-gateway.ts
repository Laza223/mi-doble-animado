import { logger } from '@/server/logger'
import { CHECKOUT_TTL_MS } from './constants'
import { PaymentGatewayError, type GatewayPayment, type GatewayPaymentStatus, type PaymentGateway } from './gateway'

// Checkout Pro vía la API de Orders, por `fetch` contra la API REST (sin SDK). Mismas defensas que el
// gateway de reel-al-toque (timeout, circuit breaker, validación del link de pago); cambia el recurso:
// se crea una order (`POST /v1/orders`) y se lee con `GET /v1/orders/{id}`.
// Doc: developers/es/docs/checkout-pro-orders (create-order, notifications) y la referencia de la API.

const API = 'https://api.mercadopago.com'
const TIMEOUT_MS = 10_000
const BREAKER_THRESHOLD = 5
const BREAKER_OPEN_MS = 30_000
/** Ids de order: `ORD…` (producción) u `ORDTST…` (prueba), letras y números en mayúscula. */
export const MP_ORDER_ID_RE = /^ORD[A-Z0-9]{8,60}$/
const MP_HOST_RE = /(^|\.)mercadopago\.com(\.[a-z]{2})?$/
const LOCAL_HOST_RE = /^(localhost|127\.0\.0\.1|\[?::1\]?|.*\.localhost)$/

// Estado de módulo (por instancia): 5 fallas seguidas abren 30 s; pasado ese tiempo deja pasar UNA de prueba.
const breaker = { failures: 0, openedAt: 0, trial: false }

function breakerGate(): void {
  if (breaker.failures < BREAKER_THRESHOLD) return
  if (Date.now() - breaker.openedAt < BREAKER_OPEN_MS || breaker.trial) {
    throw new PaymentGatewayError('Mercado Pago: circuito abierto, no se llamó')
  }
  breaker.trial = true
}

function breakerRecord(ok: boolean): void {
  breaker.trial = false
  if (ok) {
    breaker.failures = 0
    return
  }
  breaker.failures += 1
  if (breaker.failures >= BREAKER_THRESHOLD) breaker.openedAt = Date.now()
}

type MpResponse = { status: number; body: unknown }

async function request(
  token: string,
  method: 'GET' | 'POST',
  path: string,
  init: { body?: unknown; idempotencyKey?: string } = {},
): Promise<MpResponse> {
  breakerGate()
  let res: Response
  try {
    res = await fetch(`${API}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
        ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(init.idempotencyKey ? { 'X-Idempotency-Key': init.idempotencyKey } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: 'no-store',
    })
  } catch (err) {
    breakerRecord(false)
    // El mensaje no lleva headers: el token nunca llega a los logs.
    throw new PaymentGatewayError(`Mercado Pago ${method} ${path.split('?')[0]}: ${err instanceof Error ? err.name : 'error de red'}`)
  }
  if (res.status >= 500 || res.status === 429) {
    breakerRecord(false)
    throw new PaymentGatewayError(`Mercado Pago ${method} ${path.split('?')[0]}: HTTP ${res.status}`)
  }
  breakerRecord(true)
  let body: unknown = null
  try {
    body = await res.json()
  } catch {
    /* cuerpo vacío o ilegible: lo decide cada llamada según el status */
  }
  return { status: res.status, body }
}

function field(obj: unknown, key: string): unknown {
  return typeof obj === 'object' && obj !== null ? (obj as Record<string, unknown>)[key] : undefined
}

/** Montos de la API de Orders: string decimal (`"29900.00"`). A centavos enteros; ilegible = -1. */
function toCents(value: unknown): number {
  const n = typeof value === 'string' && /^\d{1,12}(\.\d{1,2})?$/.test(value.trim()) ? Number(value) : typeof value === 'number' ? value : NaN
  return Number.isFinite(n) ? Math.round(n * 100) : -1
}

/** Estado de la order (doc "Order status") → nuestro estado de pago. */
function mapStatus(status: unknown, detail: unknown): GatewayPaymentStatus {
  switch (status) {
    case 'processed':
      // `partially_refunded`: hubo una devolución parcial hecha a mano; la compra sigue en pie.
      return detail === 'accredited' || detail === 'partially_refunded' ? 'approved' : 'pending'
    case 'refunded':
      return 'refunded'
    case 'charged_back':
      return 'charged_back'
    case 'failed':
      return 'rejected'
    case 'canceled':
      return 'cancelled'
    case 'created':
    case 'processing':
    case 'action_required':
      return 'pending'
    default:
      logger.warn('mp.order.unknown_status', { status: typeof status === 'string' ? status.slice(0, 32) : typeof status })
      return 'pending'
  }
}

/** El número de operación que ve el comprador en su comprobante: `transactions.payments[].reference.id`. */
function operationIdOf(raw: unknown): string | null {
  const payments = field(field(raw, 'transactions'), 'payments')
  if (!Array.isArray(payments)) return null
  for (const p of payments) {
    const ref = field(field(p, 'reference'), 'id') ?? field(p, 'reference_id')
    if ((typeof ref === 'string' || typeof ref === 'number') && /^\d{1,20}$/.test(String(ref))) return String(ref)
  }
  return null
}

export function toOrder(raw: unknown): GatewayPayment | null {
  const id = field(raw, 'id')
  if (typeof id !== 'string' || !MP_ORDER_ID_RE.test(id)) return null
  const currency = field(raw, 'currency')
  const reference = field(raw, 'external_reference')
  return {
    mpOrderId: id,
    operationId: operationIdOf(raw),
    status: mapStatus(field(raw, 'status'), field(raw, 'status_detail')),
    // El total de la order (lo fija nuestro servidor al crearla). Se aprueba solo si además está acreditada.
    amountCents: toCents(field(raw, 'total_amount')),
    currencyId: typeof currency === 'string' ? currency : '',
    externalReference: typeof reference === 'string' ? reference : '',
  }
}

export function createMercadoPagoGateway(opts: { accessToken: string; appUrl: string }): PaymentGateway {
  const { accessToken, appUrl } = opts
  const parsedApp = new URL(appUrl)
  const https = parsedApp.protocol === 'https:'
  // MP rechaza URLs locales para volver al sitio: en local la página de descarga reconcilia sola.
  const publicHttps = https && !LOCAL_HOST_RE.test(parsedApp.hostname)

  return {
    name: 'mercadopago',
    async createCheckout(input) {
      const back = `${appUrl}/descarga/${input.orderToken}`
      const expiresAt = new Date(Date.now() + CHECKOUT_TTL_MS)
      const amount = (input.amountCents / 100).toFixed(2)
      const { status, body } = await request(accessToken, 'POST', '/v1/orders', {
        idempotencyKey: input.idempotencyKey,
        body: {
          type: 'online',
          processing_mode: 'manual',
          total_amount: amount,
          external_reference: input.externalReference,
          description: input.description,
          // Obligatorio en Checkout Pro vía Orders. Es el mail que dejó el comprador para recuperar la descarga.
          payer: { email: input.payerEmail },
          items: [
            {
              title: input.title,
              description: input.description,
              // Categoría de Mercado Pago (GET /item_categories) para un producto digital descargable.
              category_id: 'virtual_goods',
              external_code: 'mi-doble-animado',
              quantity: 1,
              unit_price: amount,
            },
          ],
          // Duración en ISO 8601. Una order sin pagar vence sola; después se abre otra.
          expiration_time: `PT${Math.round(CHECKOUT_TTL_MS / 60_000)}M`,
          config: {
            statement_descriptor: 'MIDOBLE',
            // Solo medios al instante (mismo criterio que reel-al-toque; a confirmar por Lazar): efectivo tarda 24-48 h.
            payment_method: { not_allowed_types: ['ticket', 'atm', 'bank_transfer'] },
            ...(publicHttps
              ? { online: { success_url: back, failure_url: back, pending_url: back, auto_return: 'approved' } }
              : {}),
          },
        },
      })
      const id = field(body, 'id')
      const checkoutUrl = field(body, 'checkout_url')
      if (status >= 300 || typeof id !== 'string' || !MP_ORDER_ID_RE.test(id) || typeof checkoutUrl !== 'string') {
        throw new PaymentGatewayError(`Mercado Pago no creó la order (HTTP ${status})`)
      }
      let url: URL
      try {
        url = new URL(checkoutUrl)
      } catch {
        throw new PaymentGatewayError('Mercado Pago devolvió un checkout_url ilegible')
      }
      if (url.protocol !== 'https:' || !MP_HOST_RE.test(url.hostname)) {
        throw new PaymentGatewayError(`Mercado Pago devolvió un checkout_url de otro host (${url.hostname})`)
      }
      return { mpOrderId: id, checkoutUrl: url.toString(), expiresAt }
    },

    async getOrder(mpOrderId) {
      if (!MP_ORDER_ID_RE.test(mpOrderId)) return null
      const { status, body } = await request(accessToken, 'GET', `/v1/orders/${mpOrderId}`)
      if (status === 404) return null
      const order = status < 300 ? toOrder(body) : null
      if (!order) throw new PaymentGatewayError(`Mercado Pago: respuesta inesperada al leer una order (HTTP ${status})`)
      return order
    },
  }
}

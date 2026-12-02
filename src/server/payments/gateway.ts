import { createFakeGateway } from './fake-gateway'
import { createMercadoPagoGateway } from './mp-gateway'

// Cobro del kit con Checkout Pro vía la API de Orders de Mercado Pago (la API de Preferences que usa
// reel-al-toque está marcada "será descontinuada pronto" en el panel, 2026-12-02).
// La app crea la order; el pago se da por bueno SOLO leyéndola de la API de MP (nunca del body del
// webhook ni de los parámetros de la vuelta) — ver `apply-payment.ts`.

export type CreateCheckoutInput = {
  /** `orders.id` nuestro: liga lo que cobra MP con nuestra fila (`external_reference`). */
  externalReference: string
  /** El link único de la descarga: la vuelta de MP es `${APP_URL}/descarga/<token>`. */
  orderToken: string
  /** Lo que ve la persona en el checkout. */
  title: string
  /** Detalle del ítem: Mercado Pago lo usa en la medición de calidad y en su análisis de fraude. */
  description: string
  /** Obligatorio en Checkout Pro vía Orders (`payer.email`). */
  payerEmail: string
  amountCents: number
  /** Distinta en cada intento de pago del mismo pedido (reintento después de un rechazo o vencimiento). */
  idempotencyKey: string
}

export type CheckoutResult = {
  /** Id de la order de Mercado Pago (`ORD…`). */
  mpOrderId: string
  /** Adonde se manda a la persona a pagar. */
  checkoutUrl: string
  /** Hasta cuándo se puede pagar con este link. */
  expiresAt: Date
}

export type GatewayPaymentStatus = 'pending' | 'approved' | 'rejected' | 'cancelled' | 'refunded' | 'charged_back'

/** Una order de Mercado Pago tal como la informa su API. Montos en centavos de ARS. */
export type GatewayPayment = {
  mpOrderId: string
  /** Número de operación del pago (el que ve el comprador en su comprobante), si ya hay uno. */
  operationId: string | null
  status: GatewayPaymentStatus
  amountCents: number
  currencyId: string
  externalReference: string
}

export type PaymentGateway = {
  name: 'fake' | 'mercadopago'
  createCheckout(input: CreateCheckoutInput): Promise<CheckoutResult>
  /** `null`: el proveedor no conoce esa order (404). Cualquier otra falla tira `PaymentGatewayError`. */
  getOrder(mpOrderId: string): Promise<GatewayPayment | null>
}

/** Falla del proveedor (red, timeout, 5xx, circuito abierto): el mensaje es para los logs, nunca para el cliente. */
export class PaymentGatewayError extends Error {}

type Env = Record<string, string | undefined>

export function resolveAppUrl(env: Env = process.env): string {
  const appUrl = (env.APP_URL || (env.NODE_ENV === 'production' ? '' : 'http://localhost:3200')).replace(/\/+$/, '')
  if (!appUrl) throw new Error('Falta la variable APP_URL')
  return appUrl
}

/** El checkout de prueba (`/pago-de-prueba`) existe solo con el gateway falso y fuera de producción. */
export function isFakeCheckoutEnabled(env: Env = process.env): boolean {
  const value = env.PAYMENT_GATEWAY?.trim()
  return env.NODE_ENV !== 'production' && (!value || value === 'fake')
}

export function getPaymentGateway(env: Env = process.env): PaymentGateway {
  const value = env.PAYMENT_GATEWAY?.trim()
  const production = env.NODE_ENV === 'production'
  if (!value) {
    if (production) throw new Error('Falta PAYMENT_GATEWAY')
    return createFakeGateway({ appUrl: resolveAppUrl(env) })
  }
  if (value === 'fake') {
    if (production) throw new Error('PAYMENT_GATEWAY=fake no se permite en producción')
    return createFakeGateway({ appUrl: resolveAppUrl(env) })
  }
  if (value === 'mercadopago') {
    const accessToken = env.MP_ACCESS_TOKEN?.trim()
    if (!accessToken) throw new Error('Falta MP_ACCESS_TOKEN')
    return createMercadoPagoGateway({ accessToken, appUrl: resolveAppUrl(env) })
  }
  throw new Error(`PAYMENT_GATEWAY=${value} no es un proveedor conocido`)
}

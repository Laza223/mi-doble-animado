import { CHECKOUT_TTL_MS } from './constants'
import type { GatewayPayment, PaymentGateway } from './gateway'

// Gateway falso para desarrollo (copiado de reel-al-toque y llevado a orders): el checkout es
// `/pago-de-prueba` y el resultado viaja en el id de la order, así "leerla de la API" no necesita
// estado compartido. Nunca en producción: lo impide `getPaymentGateway`.

export type FakeOutcome = 'approved' | 'rejected'

const FAKE_ID_RE = /^FAKE-(APPROVED|REJECTED|CREATED)-(\d{1,12})-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/

export function fakeOrderId(outcome: FakeOutcome | 'created', amountCents: number, externalReference: string): string {
  return `FAKE-${outcome.toUpperCase()}-${amountCents}-${externalReference.toLowerCase()}`
}

export function parseFakeOrderId(id: string): GatewayPayment | null {
  const m = FAKE_ID_RE.exec(id)
  if (!m || !m[1] || !m[2] || !m[3]) return null
  return {
    // Como en Mercado Pago, el resultado cambia el estado de LA MISMA order (la que se creó con el link).
    mpOrderId: `FAKE-CREATED-${m[2]}-${m[3]}`,
    // El "número de operación" falso es el id con el resultado: alcanza para probar /recuperar en local.
    operationId: m[1] === 'APPROVED' ? id : null,
    status: m[1] === 'APPROVED' ? 'approved' : m[1] === 'REJECTED' ? 'rejected' : 'pending',
    amountCents: Number(m[2]),
    currencyId: 'ARS',
    externalReference: m[3],
  }
}

export function createFakeGateway(opts: { appUrl: string }): PaymentGateway {
  return {
    name: 'fake',
    async createCheckout(input) {
      return {
        mpOrderId: fakeOrderId('created', input.amountCents, input.externalReference),
        checkoutUrl: `${opts.appUrl}/pago-de-prueba?ref=${encodeURIComponent(input.externalReference)}`,
        expiresAt: new Date(Date.now() + CHECKOUT_TTL_MS),
      }
    },
    async getOrder(mpOrderId) {
      return parseFakeOrderId(mpOrderId)
    },
  }
}

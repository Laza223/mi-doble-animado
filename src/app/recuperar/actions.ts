'use server'

import { redirect } from 'next/navigation'
import { parseEmail } from '@/lib/email'
import { logger } from '@/server/logger'
import { fillOperationId, findApprovedOrderByOperation, findRecoverableOrdersByEmail } from '@/server/orders'
import { confirmGatewayPayment } from '@/server/payments/confirm'
import { getPaymentGateway } from '@/server/payments/gateway'

export type RecoverState = { error?: string; email?: string; operation?: string }

const NOT_FOUND = 'No encontramos una compra aprobada con ese mail y ese número de operación. Revisá el comprobante que te mandó Mercado Pago.'
// Número de operación de Mercado Pago (solo dígitos). En desarrollo también los ids del gateway falso.
const OPERATION_RE = /^(\d{1,20}|FAKE-[A-Z]+-\d{1,12}-[0-9a-f-]{36})$/

/**
 * Recuperar la descarga sin mail: mail de la compra + número de operación del comprobante de Mercado Pago.
 * Si no aparece, se releen de la API de Mercado Pago los pedidos de ese mail que esperan el pago (el comprador
 * cerró antes de volver y el aviso no llegó) y se aplican como siempre. Nunca se aprueba nada por lo que escribe
 * la persona: el número solo elige cuál de SUS pedidos abrir.
 */
export async function recoverDownload(_prev: RecoverState, formData: FormData): Promise<RecoverState> {
  const rawEmail = formData.get('email')
  const rawOperation = formData.get('operacion')
  const email = parseEmail(rawEmail)
  const operation = typeof rawOperation === 'string' ? rawOperation.replace(/[\s.#]/g, '') : ''
  const keep = { email: typeof rawEmail === 'string' ? rawEmail.slice(0, 254) : '', operation: operation.slice(0, 80) }
  if (!email) return { error: 'Revisá el mail: tiene que ser el mismo que usaste al comprar.', ...keep }
  if (!OPERATION_RE.test(operation)) return { error: 'El número de operación son solo números. Está en el comprobante de Mercado Pago.', ...keep }

  let token: string | null = null
  try {
    const known = await findApprovedOrderByOperation(operation, email)
    if (known) token = known.accessToken
    else {
      const gateway = getPaymentGateway()
      for (const order of await findRecoverableOrdersByEmail(email)) {
        const id = order.paymentStatus === 'approved' ? order.paidMpOrderId : order.mpOrderId
        const info = id ? await gateway.getOrder(id) : null
        if (!info || info.externalReference.toLowerCase() !== order.id || info.operationId !== operation) continue
        if (order.paymentStatus === 'approved') await fillOperationId(order.id, info.mpOrderId, operation)
        else await confirmGatewayPayment(info)
        break
      }
      const applied = await findApprovedOrderByOperation(operation, email)
      if (applied) token = applied.accessToken
    }
  } catch (err) {
    logger.warn('recover.failed', { error: err instanceof Error ? err.message.slice(0, 200) : 'error' })
    return { error: 'No pudimos revisar tu compra ahora. Probá de nuevo en un rato.', ...keep }
  }
  if (!token) return { error: NOT_FOUND, ...keep }
  redirect(`/descarga/${token}`)
}

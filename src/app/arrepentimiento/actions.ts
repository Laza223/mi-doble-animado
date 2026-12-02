'use server'

import { parseEmail } from '@/lib/email'
import { logger } from '@/server/logger'
import { findApprovedOrderByOperation } from '@/server/orders'
import { createWithdrawal } from '@/server/withdrawals'

export type WithdrawalState = { code?: string; error?: string; email?: string; operation?: string; reason?: string }

const OPERATION_RE = /^[A-Za-z0-9-]{1,80}$/

/**
 * Botón de arrepentimiento. Se guarda SIEMPRE que los datos tengan forma válida (aunque no aparezca la
 * compra: puede haber un número mal copiado) y se devuelve el código de seguimiento en el momento.
 * No devuelve plata ni cierra accesos: eso se resuelve a mano.
 */
export async function requestWithdrawal(_prev: WithdrawalState, formData: FormData): Promise<WithdrawalState> {
  // Campo trampa para bots, igual que el formulario de mail.
  const trap = formData.get('sitio')
  if (typeof trap === 'string' && trap.length > 0) return { error: 'No pudimos registrar el pedido. Probá de nuevo.' }

  const rawEmail = formData.get('email')
  const rawOperation = formData.get('operacion')
  const rawReason = formData.get('motivo')
  const email = parseEmail(rawEmail)
  const operation = typeof rawOperation === 'string' ? rawOperation.replace(/[\s.#]/g, '') : ''
  // Sin caracteres nulos (Postgres los rechaza) y cortado por caracteres, no por mitades de emoji.
  const reasonText = typeof rawReason === 'string' ? Array.from(rawReason.replace(/\u0000/g, '').replace(/\r\n/g, '\n').trim()).slice(0, 500).join('') : ''
  const keep = {
    email: typeof rawEmail === 'string' ? rawEmail.slice(0, 254) : '',
    operation: operation.slice(0, 80),
    reason: reasonText,
  }
  if (!email) return { error: 'Revisá el mail: tiene que ser el mismo que usaste al comprar.', ...keep }
  if (!OPERATION_RE.test(operation)) return { error: 'Falta el número de operación. Está en el comprobante de Mercado Pago.', ...keep }

  try {
    const order = await findApprovedOrderByOperation(operation, email)
    const code = await createWithdrawal({ email, operationId: operation, orderId: order?.id ?? null, reason: reasonText || null })
    logger.info('withdrawal.requested', { code, matched: Boolean(order) })
    return { code }
  } catch (err) {
    logger.error('withdrawal.failed', { error: err instanceof Error ? err.message.slice(0, 200) : 'error' })
    return { error: 'No pudimos registrar el pedido ahora. Probá de nuevo en un rato o escribinos por Instagram.', ...keep }
  }
}

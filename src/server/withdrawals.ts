import { randomInt } from 'node:crypto'
import { db } from '@/server/supabase'

// Pedidos del botón de arrepentimiento. Solo se guardan: los resuelve una persona a mano.

// Sin 0/O ni 1/I: el código se lee y se dicta sin confundirse.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const CODE_CONSTRAINT = 'withdrawal_requests_code_key'
const OPEN_CONSTRAINT = 'withdrawal_requests_open_unique'

export function newWithdrawalCode(): string {
  let code = ''
  for (let i = 0; i < 6; i++) code += ALPHABET[randomInt(ALPHABET.length)]
  return `ARR-${code}`
}

async function findOpenCode(email: string, operationId: string): Promise<string | null> {
  const { data, error } = await db()
    .from('withdrawal_requests')
    .select('code')
    .eq('email', email)
    .eq('operation_id', operationId)
    .eq('status', 'open')
    .maybeSingle<{ code: string }>()
  if (error) throw new Error(`No se pudo leer el arrepentimiento: ${error.message}`)
  return data?.code ?? null
}

/**
 * Guarda el pedido y devuelve el código de seguimiento. Si ya hay uno abierto con ese mail y ese número,
 * devuelve el mismo código (doble envío o reintento). Reintenta si el código al azar ya existía.
 */
export async function createWithdrawal(input: { email: string; operationId: string; orderId: string | null; reason: string | null }): Promise<string> {
  const existing = await findOpenCode(input.email, input.operationId)
  if (existing) return existing
  for (let attempt = 0; attempt < 3; attempt++) {
    const code = newWithdrawalCode()
    const { error } = await db().from('withdrawal_requests').insert({
      code,
      email: input.email,
      operation_id: input.operationId,
      order_id: input.orderId,
      reason: input.reason,
    })
    if (!error) return code
    if (error.code === '23505' && error.message.includes(OPEN_CONSTRAINT)) {
      const raced = await findOpenCode(input.email, input.operationId)
      if (raced) return raced
    }
    if (error.code !== '23505' || !error.message.includes(CODE_CONSTRAINT)) throw new Error(`No se pudo guardar el arrepentimiento: ${error.message}`)
  }
  throw new Error('No se pudo generar un código de seguimiento')
}

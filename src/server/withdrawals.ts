import { randomInt } from 'node:crypto'
import { db } from '@/server/supabase'

// Pedidos del botón de arrepentimiento. Solo se guardan: los resuelve una persona a mano.

// Sin 0/O ni 1/I: el código se lee y se dicta sin confundirse.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function newWithdrawalCode(): string {
  let code = ''
  for (let i = 0; i < 6; i++) code += ALPHABET[randomInt(ALPHABET.length)]
  return `ARR-${code}`
}

/** Guarda el pedido y devuelve el código de seguimiento. Reintenta si el código ya existía. */
export async function createWithdrawal(input: { email: string; operationId: string; orderId: string | null; reason: string | null }): Promise<string> {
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
    // 23505 = único repetido: solo vale la pena reintentar si chocó el código.
    if (error.code !== '23505' || !error.message.includes('code')) throw new Error(`No se pudo guardar el arrepentimiento: ${error.message}`)
  }
  throw new Error('No se pudo generar un código de seguimiento')
}

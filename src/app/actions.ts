'use server'

import { parseEmail } from '@/lib/email'
import { parseSource } from '@/lib/source'
import { recordVisit, saveLead } from '@/server/leads'
import { logger } from '@/server/logger'

export type LeadState = { ok?: boolean; error?: string; email?: string }

/** Guarda el mail del interesado con la cuenta de la que vino. */
export async function submitLead(_prev: LeadState, formData: FormData): Promise<LeadState> {
  // Campo trampa: una persona no lo ve ni lo completa. Si viene lleno, se responde "listo" y no se guarda.
  const trap = formData.get('sitio')
  if (typeof trap === 'string' && trap.length > 0) return { ok: true }

  const rawEmail = formData.get('email')
  const email = parseEmail(rawEmail)
  if (!email) return { error: 'Revisá tu mail: así como está no te puedo escribir.', email: typeof rawEmail === 'string' ? rawEmail.slice(0, 254) : '' }

  try {
    await saveLead({ email, source: parseSource(formData.get('de')) })
  } catch (err) {
    logger.error('lead.failed', { error: err instanceof Error ? err.message.slice(0, 200) : 'error' })
    return { error: 'No pude guardar tu mail. Probá de nuevo en un rato.', email }
  }
  return { ok: true }
}

/** Anota una visita con su cuenta. Nunca rompe la página: si falla, queda en los logs. */
export async function trackVisit(rawSource: string): Promise<void> {
  try {
    await recordVisit(parseSource(rawSource))
  } catch (err) {
    logger.warn('visit.failed', { error: err instanceof Error ? err.message.slice(0, 200) : 'error' })
  }
}

import type { Source } from '@/lib/source'
import { db } from '@/server/supabase'

// Interesados (mail) y visitas. Las dos tablas guardan de qué cuenta vino cada uno.

/** Guarda el mail. Si ya estaba, no falla ni pisa la cuenta de la primera vez. */
export async function saveLead(input: { email: string; source: Source }): Promise<void> {
  const { error } = await db().from('leads').upsert({ email: input.email, source: input.source }, { onConflict: 'email', ignoreDuplicates: true })
  if (error) throw new Error(`No se pudo guardar el mail: ${error.message}`)
}

/** Anota una visita: solo la cuenta y la fecha, ningún dato de la persona. */
export async function recordVisit(source: Source): Promise<void> {
  const { error } = await db().from('visits').insert({ source })
  if (error) throw new Error(`No se pudo anotar la visita: ${error.message}`)
}

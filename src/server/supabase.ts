import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// Cliente con la clave secreta: SOLO desde el servidor (Server Components, Server Actions, Route Handlers).
// La base no tiene políticas para anon/authenticated, así que sin esta clave no se lee nada.

let client: SupabaseClient | null = null

export function db(): SupabaseClient {
  if (typeof window !== 'undefined') throw new Error('db() solo corre en el servidor')
  if (client) return client
  const url = process.env.SUPABASE_URL?.trim()
  const key = process.env.SUPABASE_SECRET_KEY?.trim()
  if (!url || !key) throw new Error('Faltan SUPABASE_URL o SUPABASE_SECRET_KEY')
  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    // `signal` saca cada lectura de la memoización de Next (que reusa GETs iguales dentro de un render):
    // la página de descarga lee la orden, la reconcilia y la vuelve a leer, y la segunda lectura tiene que ser fresca.
    global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store', signal: init?.signal ?? AbortSignal.timeout(15_000) }) },
  })
  return client
}

export const KIT_BUCKET = 'kit'

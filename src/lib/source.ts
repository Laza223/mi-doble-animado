// De qué cuenta de Instagram vino la visita: `?de=futbol`, `?de=marcas`, `?de=terror`.
// Cualquier otra cosa (sin marca, marca inventada) es `directo`: nunca se guarda texto libre.

export const ACCOUNT_SOURCES = ['futbol', 'marcas', 'terror'] as const
export type AccountSource = (typeof ACCOUNT_SOURCES)[number]
export type Source = AccountSource | 'directo'

export function isAccountSource(value: unknown): value is AccountSource {
  return typeof value === 'string' && (ACCOUNT_SOURCES as readonly string[]).includes(value)
}

/** Normaliza lo que venga (query, campo oculto, localStorage) a una marca conocida. */
export function parseSource(raw: unknown): Source {
  if (typeof raw !== 'string') return 'directo'
  const value = raw.trim().toLowerCase()
  return isAccountSource(value) ? value : 'directo'
}

/** Lee `?de=` de un query string (`location.search`). */
export function sourceFromSearch(search: string): Source {
  return parseSource(new URLSearchParams(search).get('de'))
}

/** Dónde se guarda la marca en el navegador para que viaje con el mail y con la compra. */
export const SOURCE_STORAGE_KEY = 'mda_de'

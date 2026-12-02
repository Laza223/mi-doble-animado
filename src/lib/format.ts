const ars = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 })

/** `2000000` → `$20.000`. Siempre pesos enteros: los precios no llevan centavos. */
export function formatArs(cents: number): string {
  return `$${ars.format(Math.round(cents / 100))}`
}

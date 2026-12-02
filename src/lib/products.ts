// Un solo producto y dos precios (decidido por Lazar, BRIEF.md): $29.900 los primeros 30 accesos,
// después $49.900. Montos en centavos de ARS. Es la única fuente de precios: el pedido copia el monto
// al crearse y el pago se compara contra esa copia.

export const PRODUCT_NAME = 'Mi Doble Animado'
export const PRODUCT_DESCRIPTION = 'Kit digital descargable: carpeta instalable (ZIP) y método en PDF'

export const LAUNCH_PRICE_CENTS = 29_900_00
export const REGULAR_PRICE_CENTS = 49_900_00
/** Cuántos accesos salen al precio de lanzamiento. */
export const LAUNCH_SLOTS = 30

/** Accesos de lanzamiento que quedan, según los pagos aprobados reales. Nunca negativo. */
export function launchSlotsLeft(approvedOrders: number): number {
  return Math.max(0, LAUNCH_SLOTS - Math.max(0, Math.floor(approvedOrders)))
}

/** El precio que le toca a un pedido nuevo, según cuántos pagos aprobados hay. */
export function priceCentsFor(approvedOrders: number): number {
  return launchSlotsLeft(approvedOrders) > 0 ? LAUNCH_PRICE_CENTS : REGULAR_PRICE_CENTS
}

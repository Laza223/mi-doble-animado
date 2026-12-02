/** Cuánto vive un link de pago (order de Checkout Pro sin pagar). */
export const CHECKOUT_TTL_MS = 60 * 60 * 1000

/** Un link que vence antes de esto no se reusa: no alcanza para pagar tranquilo. */
export const CHECKOUT_REUSE_MARGIN_MS = 10 * 60 * 1000

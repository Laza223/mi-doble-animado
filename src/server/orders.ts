import { randomBytes, randomUUID } from 'node:crypto'
import { priceCentsFor } from '@/lib/products'
import type { Source } from '@/lib/source'
import type { OrderPaymentRow, OrderPaymentStatus, OrderPaymentStore } from '@/server/payments/apply-payment'
import { db } from '@/server/supabase'

// Acceso a `orders`. Todo pasa por acá: ninguna página arma queries sueltas.
// Adaptado de reel-al-toque (src/server/orders.ts): acá hay un solo producto y el pedido guarda de qué cuenta vino.

export type Order = {
  id: string
  accessToken: string
  amountCents: number
  customerEmail: string
  source: Source
  paymentStatus: OrderPaymentStatus
  /** La order de Mercado Pago del link de pago vigente. */
  mpOrderId: string | null
  /** La order de Mercado Pago que aprobó el pedido. */
  paidMpOrderId: string | null
  /** Número de operación del comprobante de Mercado Pago. */
  mpOperationId: string | null
  paidAt: string | null
  linkEmailedAt: string | null
  /** Link de pago abierto (se reusa mientras no venza). */
  checkoutUrl: string | null
  checkoutExpiresAt: string | null
}

type OrderRow = {
  id: string
  access_token: string
  amount_cents: number
  customer_email: string
  source: Source
  payment_status: OrderPaymentStatus
  mp_order_id: string | null
  paid_mp_order_id: string | null
  mp_operation_id: string | null
  paid_at: string | null
  link_emailed_at: string | null
  checkout_url: string | null
  checkout_expires_at: string | null
}

const COLUMNS =
  'id, access_token, amount_cents, customer_email, source, payment_status, mp_order_id, paid_mp_order_id, mp_operation_id, paid_at, link_emailed_at, checkout_url, checkout_expires_at'

/** El link de la descarga: 32 bytes al azar en base64url (43 caracteres). */
export const ORDER_TOKEN_RE = /^[A-Za-z0-9_-]{43}$/

function toOrder(row: OrderRow): Order {
  return {
    id: row.id,
    accessToken: row.access_token,
    amountCents: row.amount_cents,
    customerEmail: row.customer_email,
    source: row.source,
    paymentStatus: row.payment_status,
    mpOrderId: row.mp_order_id,
    paidMpOrderId: row.paid_mp_order_id,
    mpOperationId: row.mp_operation_id,
    paidAt: row.paid_at,
    linkEmailedAt: row.link_emailed_at,
    checkoutUrl: row.checkout_url,
    checkoutExpiresAt: row.checkout_expires_at,
  }
}

/** Cuántos accesos se vendieron de verdad (pagos aprobados). De acá sale el contador y el precio. */
export async function countApprovedOrders(): Promise<number> {
  const { count, error } = await db().from('orders').select('id', { count: 'exact', head: true }).eq('payment_status', 'approved')
  if (error || count === null) throw new Error(`No se pudieron contar las ventas: ${error?.message ?? 'sin datos'}`)
  return count
}

/**
 * Crea el pedido pendiente con el precio vigente en este momento (lanzamiento mientras haya menos de 30
 * pagos aprobados). Dos compras simultáneas sobre el último acceso pueden entrar las dos al precio de
 * lanzamiento: se acepta, es a favor del comprador.
 */
export async function createOrder(input: { email: string; source: Source }): Promise<Order> {
  const amountCents = priceCentsFor(await countApprovedOrders())
  const { data, error } = await db()
    .from('orders')
    .insert({
      id: randomUUID(),
      access_token: randomBytes(32).toString('base64url'),
      amount_cents: amountCents,
      customer_email: input.email,
      source: input.source,
    })
    .select(COLUMNS)
    .single<OrderRow>()
  if (error || !data) throw new Error(`No se pudo crear la orden: ${error?.message ?? 'sin datos'}`)
  return toOrder(data)
}

export async function setCheckout(orderId: string, checkout: { mpOrderId: string; checkoutUrl: string; expiresAt: Date }): Promise<void> {
  const { error } = await db()
    .from('orders')
    .update({
      mp_order_id: checkout.mpOrderId,
      checkout_url: checkout.checkoutUrl,
      checkout_expires_at: checkout.expiresAt.toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', orderId)
  if (error) throw new Error(`No se pudo guardar el link de pago: ${error.message}`)
}

export async function getOrderByToken(token: string): Promise<Order | null> {
  if (!ORDER_TOKEN_RE.test(token)) return null
  const { data, error } = await db().from('orders').select(COLUMNS).eq('access_token', token).maybeSingle<OrderRow>()
  if (error) throw new Error(`No se pudo leer la orden: ${error.message}`)
  return data ? toOrder(data) : null
}

export async function getOrderById(id: string): Promise<Order | null> {
  const { data, error } = await db().from('orders').select(COLUMNS).eq('id', id).maybeSingle<OrderRow>()
  if (error) throw new Error(`No se pudo leer la orden: ${error.message}`)
  return data ? toOrder(data) : null
}

/**
 * Para recuperar la descarga sin mail: el pedido aprobado con ESE número de operación y ESE mail. Pedir las
 * dos cosas juntas evita que alguien adivine números de operación ajenos.
 */
export async function findApprovedOrderByOperation(operationId: string, email: string): Promise<Order | null> {
  const { data, error } = await db()
    .from('orders')
    .select(COLUMNS)
    .eq('mp_operation_id', operationId)
    .eq('customer_email', email)
    .eq('payment_status', 'approved')
    .limit(1)
    .maybeSingle<OrderRow>()
  if (error) throw new Error(`No se pudo leer la orden: ${error.message}`)
  return data ? toOrder(data) : null
}

/**
 * Los pedidos de ese mail que se pueden reconciliar al recuperar: los que esperan el pago con un link abierto
 * (el aviso de Mercado Pago no llegó) y los aprobados a los que les falta el número de operación.
 */
export async function findRecoverableOrdersByEmail(email: string): Promise<Order[]> {
  const { data, error } = await db()
    .from('orders')
    .select(COLUMNS)
    .eq('customer_email', email)
    .or('and(payment_status.in.(pending,rejected),mp_order_id.not.is.null),and(payment_status.eq.approved,mp_operation_id.is.null)')
    .order('created_at', { ascending: false })
    .limit(5)
    .returns<OrderRow[]>()
  if (error) throw new Error(`No se pudieron leer las órdenes: ${error.message}`)
  return (data ?? []).map(toOrder)
}

/** Completa el número de operación de un pedido aprobado que no lo tenía (solo si sigue vacío). */
export async function fillOperationId(orderId: string, paidMpOrderId: string, operationId: string): Promise<void> {
  const { error } = await db()
    .from('orders')
    .update({ mp_operation_id: operationId, updated_at: new Date().toISOString() })
    .eq('id', orderId)
    .eq('paid_mp_order_id', paidMpOrderId)
    .is('mp_operation_id', null)
  if (error) throw new Error(`No se pudo guardar el número de operación: ${error.message}`)
}

export async function markLinkEmailed(orderId: string): Promise<void> {
  const { error } = await db().from('orders').update({ link_emailed_at: new Date().toISOString() }).eq('id', orderId)
  if (error) throw new Error(`No se pudo registrar el mail: ${error.message}`)
}

/** Updates condicionales: cada uno cambia la fila solo si sigue en el estado esperado. */
export const ordersPaymentStore: OrderPaymentStore = {
  async findForPayment(orderId) {
    const { data, error } = await db()
      .from('orders')
      .select('id, amount_cents, payment_status, paid_mp_order_id, mp_order_id')
      .eq('id', orderId)
      .maybeSingle<{ id: string; amount_cents: number; payment_status: OrderPaymentStatus; paid_mp_order_id: string | null; mp_order_id: string | null }>()
    if (error) throw new Error(`No se pudo leer la orden: ${error.message}`)
    if (!data) return null
    const row: OrderPaymentRow = {
      id: data.id,
      amountCents: data.amount_cents,
      paymentStatus: data.payment_status,
      paidMpOrderId: data.paid_mp_order_id,
      currentMpOrderId: data.mp_order_id,
    }
    return row
  },
  async markApproved(orderId, mpOrderId, operationId) {
    const now = new Date().toISOString()
    const { data, error } = await db()
      .from('orders')
      .update({ payment_status: 'approved', paid_mp_order_id: mpOrderId, mp_operation_id: operationId, paid_at: now, updated_at: now })
      .eq('id', orderId)
      .in('payment_status', ['pending', 'rejected'])
      .is('paid_mp_order_id', null)
      .select('id')
    if (error) throw new Error(`No se pudo aprobar la orden: ${error.message}`)
    return (data ?? []).length === 1
  },
  async markRejected(orderId) {
    const { data, error } = await db()
      .from('orders')
      .update({ payment_status: 'rejected', updated_at: new Date().toISOString() })
      .eq('id', orderId)
      .eq('payment_status', 'pending')
      .select('id')
    if (error) throw new Error(`No se pudo actualizar la orden: ${error.message}`)
    return (data ?? []).length === 1
  },
  async markReversed(orderId, mpOrderId, status) {
    const { data, error } = await db()
      .from('orders')
      .update({ payment_status: status, updated_at: new Date().toISOString() })
      .eq('id', orderId)
      .eq('payment_status', 'approved')
      .eq('paid_mp_order_id', mpOrderId)
      .select('id')
    if (error) throw new Error(`No se pudo actualizar la orden: ${error.message}`)
    return (data ?? []).length === 1
  },
}

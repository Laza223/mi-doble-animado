import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { formatArs } from '@/lib/format'
import { PRODUCT_NAME } from '@/lib/products'
import { getOrderById } from '@/server/orders'
import { fakeOrderId } from '@/server/payments/fake-gateway'
import { isFakeCheckoutEnabled } from '@/server/payments/gateway'

export const metadata: Metadata = { title: 'Pago de prueba', robots: { index: false } }

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

// Checkout de mentira para desarrollo: hace de Mercado Pago. No existe en producción ni con el gateway real.
export default async function FakeCheckoutPage({ searchParams }: PageProps<'/pago-de-prueba'>) {
  if (!isFakeCheckoutEnabled()) notFound()
  const { ref } = await searchParams
  if (typeof ref !== 'string' || !UUID_RE.test(ref)) notFound()
  const order = await getOrderById(ref)
  if (!order) notFound()

  const back = (outcome: 'approved' | 'rejected') =>
    `/descarga/${order.accessToken}?order_id=${fakeOrderId(outcome, order.amountCents, order.id)}&status=${outcome}`
  const option = 'inline-flex min-h-12 items-center justify-center rounded-xl border-2 border-ink px-5 py-3 text-center font-bold'

  return (
    <main className="mx-auto max-w-xl px-5 py-10">
      <p className="inline-block rounded-full border-2 border-ink bg-sky px-3 py-1 text-sm font-bold">Solo desarrollo</p>
      <h1 className="mt-4 font-display text-3xl font-extrabold">Pago de prueba</h1>
      <p className="mt-2 text-ink/70">Esta página reemplaza a Mercado Pago mientras no hay credenciales.</p>
      <p className="mt-6 font-display text-2xl font-bold">
        {PRODUCT_NAME} · {formatArs(order.amountCents)}
      </p>
      <div className="mt-6 grid gap-3">
        <Link href={back('approved')} className={`${option} bg-ok text-white`}>
          Aprobar el pago
        </Link>
        <Link href={back('rejected')} className={`${option} bg-stop text-white`}>
          Rechazar el pago
        </Link>
        <Link href={`/descarga/${order.accessToken}`} className={`${option} bg-white`}>
          Volver sin pagar
        </Link>
      </div>
    </main>
  )
}

import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { formatArs } from '@/lib/format'
import { priceCentsFor, PRODUCT_NAME } from '@/lib/products'
import { isSalesOpen, REQUIREMENT } from '@/lib/site'
import { countApprovedOrders } from '@/server/orders'
import { CheckoutForm } from './checkout-form'

export const metadata: Metadata = { title: 'Comprar — Mi Doble Animado', robots: { index: false } }

// Siempre al momento: el precio que se muestra acá es el que se va a cobrar (sale del conteo real de ventas).
export const dynamic = 'force-dynamic'

export default async function BuyPage() {
  if (!isSalesOpen()) redirect('/#final')
  const price = formatArs(priceCentsFor(await countApprovedOrders()))

  return (
    <main className="mx-auto min-h-dvh max-w-xl px-5 py-6">
      <Link href="/#precio" className="inline-flex min-h-12 items-center gap-1 font-semibold underline underline-offset-4">
        ← Volver
      </Link>
      <h1 className="mt-2 font-display text-[2.25rem] leading-none font-extrabold tracking-tight">Ya casi es tuyo</h1>

      <section className="mt-6 rounded-2xl border-2 border-ink bg-white p-5 shadow-sticker" aria-label="Tu compra">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-display text-2xl font-extrabold">{PRODUCT_NAME}</p>
          <p className="font-display text-3xl font-extrabold tracking-tight">{price}</p>
        </div>
        <ul className="mt-4 grid gap-1.5 text-ink/80">
          <li>✓ La carpeta instalable (ZIP)</li>
          <li>✓ El método (PDF)</li>
          <li>✓ Pago único, en pesos</li>
        </ul>
        <p className="mt-4 rounded-xl border-2 border-mid bg-tint p-3 text-sm font-semibold">{REQUIREMENT}</p>
      </section>

      <section className="mt-6">
        <CheckoutForm priceLabel={price} />
      </section>

      <ol className="mt-8 grid gap-2 rounded-2xl bg-tint p-5 text-sm text-ink/80">
        <li>
          <strong className="text-ink">1.</strong> Pagás en Mercado Pago con tarjeta o dinero en cuenta.
        </li>
        <li>
          <strong className="text-ink">2.</strong> Volvés a tu página de descarga. Si la perdés, la recuperás con tu mail y el número de operación.
        </li>
        <li>
          <strong className="text-ink">3.</strong> Bajás la carpeta y el PDF, y seguís la guía.
        </li>
      </ol>
    </main>
  )
}

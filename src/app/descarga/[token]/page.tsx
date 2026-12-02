import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Doble } from '@/components/doble'
import { Button, Notice, Wordmark } from '@/components/ui'
import { formatArs } from '@/lib/format'
import { PRODUCT_NAME } from '@/lib/products'
import { ACCOUNTS, REQUIREMENT } from '@/lib/site'
import { KIT_FILES, type KitFile } from '@/server/kit'
import { getOrderByToken } from '@/server/orders'
import { syncOrderPayment } from '@/server/payments/confirm'
import { downloadKitFile, retryPayment } from './actions'

export const metadata: Metadata = { title: 'Tu descarga — Mi Doble Animado', robots: { index: false, follow: false } }

// La página de descarga (link único). Los botones aparecen SOLO con el pago aprobado, y la aprobación
// sale de la API de Mercado Pago (`syncOrderPayment`), nunca de los parámetros de la vuelta.
export default async function DownloadPage({ params, searchParams }: PageProps<'/descarga/[token]'>) {
  const { token } = await params
  const sp = await searchParams
  let order = await getOrderByToken(token)
  if (!order) notFound()

  let providerReachable = true
  if (order.paymentStatus !== 'approved') {
    // `order_id` de la vuelta (si viene) se usa solo como pista de qué order consultar en la API.
    const hint = typeof sp.order_id === 'string' ? sp.order_id : undefined
    providerReachable = await syncOrderPayment(order, hint)
    order = (await getOrderByToken(token)) ?? order
  }

  return (
    <main className="mx-auto min-h-dvh max-w-xl px-5 pt-6 pb-16">
      <Wordmark />
      <p className="mt-6 text-sm font-bold tracking-widest text-ink/60 uppercase">Tu compra</p>
      <h1 className="mt-1 font-display text-[2.25rem] leading-none font-extrabold tracking-tight">
        {PRODUCT_NAME}
      </h1>
      <p className="mt-1 font-display text-xl font-bold text-ink/70">{formatArs(order.amountCents)} · pago único</p>

      <div className="mt-6">
        {order.paymentStatus === 'approved' ? (
          <Approved token={token} failed={sp.error === 'descarga'} />
        ) : order.paymentStatus === 'rejected' ? (
          <Unpaid
            token={token}
            tone="stop"
            title="Tu pago no se aprobó"
            detail={
              providerReachable
                ? 'Ese intento no se cobró. Podés probar de nuevo con otra tarjeta o con dinero en cuenta de Mercado Pago.'
                : 'Mercado Pago no nos respondió. Si ya volviste a pagar, esperá un minuto y tocá "Ya pagué".'
            }
            cta="Probar de nuevo"
            failed={sp.error === 'pago'}
          />
        ) : order.paymentStatus === 'pending' ? (
          <Unpaid
            token={token}
            tone="wait"
            title={providerReachable ? 'Todavía no vemos tu pago' : 'Estamos confirmando tu pago'}
            detail={
              providerReachable
                ? 'Si ya pagaste, puede tardar unos segundos: tocá "Ya pagué". Si no, podés pagar ahora.'
                : 'Mercado Pago no nos respondió. Esperá un minuto y tocá "Ya pagué".'
            }
            cta="Ir a pagar"
            failed={sp.error === 'pago'}
          />
        ) : (
          <Notice tone="stop" title="Esta compra no está activa">
            El pago se devolvió o se desconoció en Mercado Pago.
          </Notice>
        )}
      </div>
    </main>
  )
}

function Approved({ token, failed }: { token: string; failed: boolean }) {
  const files = Object.keys(KIT_FILES) as KitFile[]
  return (
    <div className="grid gap-5">
      <div className="flex items-center gap-4 rounded-2xl border-2 border-ink bg-white p-4 shadow-sticker">
        <Doble pose="celebra" hero className="w-20 shrink-0" />
        <p>
          <span className="block font-display text-2xl leading-tight font-extrabold">¡Pago aprobado!</span>
          <span className="text-ink/75">Ya es tuyo. Guardá esta página en favoritos.</span>
        </p>
      </div>
      {failed ? (
        <Notice tone="stop" title="No pudimos preparar ese archivo">
          Probá de nuevo en un rato. Tu compra está registrada: no perdiste nada.
        </Notice>
      ) : null}
      <div className="grid gap-3">
        {files.map((file, i) => (
          <form key={file} action={downloadKitFile.bind(null, token, file)}>
            <Button type="submit" variant={i === 0 ? 'action' : 'secondary'} className="w-full">
              Bajar {KIT_FILES[file].label}
            </Button>
          </form>
        ))}
      </div>
      <p className="text-sm text-ink/70">Cada descarga queda registrada con fecha. {REQUIREMENT}.</p>
      <p className="text-sm text-ink/70">
        Si perdés esta página, la recuperás en{' '}
        <Link href="/recuperar" className="font-semibold underline underline-offset-2">
          Recuperar mi descarga
        </Link>{' '}
        con tu mail y el número de operación del comprobante de Mercado Pago. ¿Algo no anda? Escribí por Instagram a {ACCOUNTS.map((a) => a.handle).join(', ')}.
      </p>
    </div>
  )
}

function Unpaid(props: { token: string; tone: 'wait' | 'stop'; title: string; detail: string; cta: string; failed: boolean }) {
  return (
    <div className="grid gap-4">
      <Notice tone={props.tone} title={props.title}>
        {props.detail}
      </Notice>
      {props.failed ? <Notice tone="stop" title="No pudimos abrir el pago. Probá de nuevo en un rato." /> : null}
      <form action={retryPayment.bind(null, props.token)}>
        <Button type="submit" className="w-full">
          {props.cta}
        </Button>
      </form>
      <Link
        href={`/descarga/${props.token}`}
        className="inline-flex min-h-12 items-center justify-center rounded-xl border-2 border-ink bg-white px-5 font-display text-lg font-bold shadow-sticker-sm"
      >
        Ya pagué, revisar de nuevo
      </Link>
    </div>
  )
}

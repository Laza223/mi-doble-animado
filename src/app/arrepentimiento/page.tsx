import type { Metadata } from 'next'
import Link from 'next/link'
import { Wordmark } from '@/components/ui'
import { WithdrawalForm } from './withdrawal-form'

export const metadata: Metadata = { title: 'Botón de arrepentimiento — Mi Doble Animado' }

export default function WithdrawalPage() {
  return (
    <main className="mx-auto min-h-dvh max-w-xl px-5 pt-6 pb-16">
      <Wordmark />
      <h1 className="mt-6 font-display text-[2.25rem] leading-none font-extrabold tracking-tight">Botón de arrepentimiento</h1>
      <p className="mt-3 text-ink/80">
        Tenés 10 días corridos desde la compra para arrepentirte, siempre que no hayas descargado el kit. Completá estos
        datos y te damos un código de seguimiento en el momento.
      </p>
      <p className="mt-2 mb-6 text-sm text-ink/70">
        Más detalle en los{' '}
        <Link href="/terminos" className="underline underline-offset-2">
          términos
        </Link>
        .
      </p>
      <WithdrawalForm />
    </main>
  )
}

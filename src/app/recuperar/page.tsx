import type { Metadata } from 'next'
import { Wordmark } from '@/components/ui'
import { RecoverForm } from './recover-form'

export const metadata: Metadata = { title: 'Recuperar mi descarga — Mi Doble Animado', robots: { index: false } }

export default function RecoverPage() {
  return (
    <main className="mx-auto min-h-dvh max-w-xl px-5 pt-6 pb-16">
      <Wordmark />
      <h1 className="mt-6 font-display text-[2.25rem] leading-none font-extrabold tracking-tight">Recuperá tu descarga</h1>
      <p className="mt-3 mb-6 text-ink/80">Si ya compraste y perdiste la página de descarga, la encontrás con estos dos datos.</p>
      <RecoverForm />
    </main>
  )
}

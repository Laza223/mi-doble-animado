import type { Metadata } from 'next'
import { Wordmark } from '@/components/ui'

export const metadata: Metadata = { title: 'Términos — Mi Doble Animado' }

// PENDIENTE (ver PENDIENTES.md): el texto lo define Lazar (BRIEF: los textos legales se le preguntan,
// no se inventan). Hasta entonces la página existe para que el link de la landing y del checkout no
// quede roto. NO prender SALES_OPEN con esta página sin texto.
export default function TermsPage() {
  return (
    <main className="mx-auto max-w-xl px-5 py-12">
      <Wordmark />
      <h1 className="mt-8 font-display text-4xl font-extrabold tracking-tight">Términos</h1>
      <p className="mt-4 text-ink/70">Estamos terminando de escribir esta página.</p>
    </main>
  )
}

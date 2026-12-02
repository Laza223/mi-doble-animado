'use client'

import Link from 'next/link'
import { Button, Wordmark } from '@/components/ui'

// Pantalla de error amable para cualquier falla inesperada (en vez de la genérica de Next).
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto grid min-h-dvh max-w-xl content-center gap-5 px-5 py-12">
      <Wordmark />
      <h1 className="font-display text-3xl leading-tight font-extrabold">Algo salió mal</h1>
      <p className="text-ink/70">No se perdió nada. Probá de nuevo en unos segundos.</p>
      <Button type="button" onClick={reset}>
        Probar de nuevo
      </Button>
      <Link href="/" className="text-center font-semibold underline underline-offset-4">
        Ir al inicio
      </Link>
    </main>
  )
}

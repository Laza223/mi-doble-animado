'use client'

import { accountBySource } from '@/lib/site'
import { useSource } from './use-source'

/**
 * El renglón de arriba del título. Al que llega desde una de las tres cuentas le dice de dónde viene;
 * al resto, de qué se trata. Ocupa siempre la misma altura para que el título no salte.
 */
export function SourceGreeting() {
  const account = accountBySource(useSource())
  return (
    <p className="min-h-6 text-sm font-bold tracking-wide text-ink/60 uppercase">
      {account ? `Venís de ${account.name}. Esos videos los hace este doble.` : 'Videos animados con tu propio personaje'}
    </p>
  )
}

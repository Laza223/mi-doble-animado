'use client'

import { useActionState } from 'react'
import { Button, Notice } from '@/components/ui'
import { recoverDownload, type RecoverState } from './actions'

const input = 'min-h-12 rounded-xl border-2 border-ink bg-white px-4 text-lg placeholder:text-ink/40 focus:outline-none'

export function RecoverForm() {
  const [state, action, pending] = useActionState<RecoverState, FormData>(recoverDownload, {})
  return (
    <form action={action} className="grid gap-4" noValidate>
      <div className="grid gap-2">
        <label htmlFor="email" className="font-display text-lg font-bold">
          El mail que usaste al comprar
        </label>
        <input id="email" name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} required defaultValue={state.email} placeholder="tu@mail.com" className={input} />
      </div>
      <div className="grid gap-2">
        <label htmlFor="operacion" className="font-display text-lg font-bold">
          Número de operación
        </label>
        <input id="operacion" name="operacion" inputMode="numeric" autoComplete="off" required defaultValue={state.operation} placeholder="Ej.: 123456789012" aria-describedby="operacion-ayuda" className={input} />
        <p id="operacion-ayuda" className="text-sm text-ink/70">
          Está en el comprobante que te mandó Mercado Pago, y en tu actividad de Mercado Pago.
        </p>
      </div>
      {state.error ? <Notice tone="stop" title={state.error} /> : null}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? 'Buscando tu compra…' : 'Recuperar mi descarga'}
      </Button>
    </form>
  )
}

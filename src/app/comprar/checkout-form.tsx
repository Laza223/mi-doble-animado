'use client'

import Link from 'next/link'
import { useActionState } from 'react'
import { Button, Notice } from '@/components/ui'
import { useSource } from '@/components/use-source'
import { startCheckout, type CheckoutState } from './actions'

export function CheckoutForm({ priceLabel }: { priceLabel: string }) {
  const [state, action, pending] = useActionState<CheckoutState, FormData>(startCheckout, {})
  const source = useSource()
  return (
    <form action={action} className="grid gap-4" noValidate>
      <input type="hidden" name="de" value={source} />
      <div className="grid gap-2">
        <label htmlFor="email" className="font-display text-lg font-bold">
          Tu mail
        </label>
        <input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          defaultValue={state.email}
          placeholder="tu@mail.com"
          aria-describedby="email-ayuda"
          aria-invalid={state.error ? true : undefined}
          className="min-h-12 rounded-xl border-2 border-ink bg-white px-4 text-lg placeholder:text-ink/40 focus:outline-none"
        />
        <p id="email-ayuda" className="text-sm text-ink/70">
          Con este mail recuperás la descarga si perdés el link. Escribilo bien.
        </p>
      </div>
      {state.error ? <Notice tone="stop" title={state.error} /> : null}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? 'Abriendo Mercado Pago…' : `Pagar ${priceLabel} con Mercado Pago`}
      </Button>
      <p className="text-center text-xs text-ink/70">
        Al comprar aceptás los{' '}
        <Link href="/terminos" className="underline underline-offset-2">
          términos
        </Link>
        .
      </p>
    </form>
  )
}

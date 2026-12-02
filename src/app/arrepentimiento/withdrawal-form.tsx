'use client'

import { useActionState } from 'react'
import { Button, Notice } from '@/components/ui'
import { requestWithdrawal, type WithdrawalState } from './actions'

const input = 'min-h-12 rounded-xl border-2 border-ink bg-white px-4 text-lg placeholder:text-ink/40 focus:outline-none'

export function WithdrawalForm() {
  const [state, action, pending] = useActionState<WithdrawalState, FormData>(requestWithdrawal, {})

  if (state.code) {
    return (
      <div className="grid gap-4" role="status">
        <Notice tone="ok" title="Recibimos tu pedido de arrepentimiento" />
        <p className="text-ink/80">Tu código de seguimiento es:</p>
        <p className="rounded-xl border-2 border-ink bg-white px-4 py-3 text-center font-display text-3xl font-extrabold tracking-widest">
          {state.code}
        </p>
        <p className="text-ink/80">
          Guardalo como comprobante y citalo si nos escribís por Instagram. Revisamos tu compra y te escribimos al mail
          que dejaste. Si algún dato no coincide con una compra, te escribimos para confirmarlo. Si no descargaste el kit,
          te devolvemos el total por Mercado Pago.
        </p>
      </div>
    )
  }

  return (
    <form action={action} className="grid gap-4" noValidate>
      <input type="text" name="sitio" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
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
      <div className="grid gap-2">
        <label htmlFor="motivo" className="font-display text-lg font-bold">
          Motivo <span className="font-sans text-base font-normal text-ink/60">(opcional)</span>
        </label>
        <textarea id="motivo" name="motivo" rows={3} maxLength={500} defaultValue={state.reason} className="rounded-xl border-2 border-ink bg-white px-4 py-3 text-lg focus:outline-none" />
      </div>
      {state.error ? <Notice tone="stop" title={state.error} /> : null}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? 'Registrando…' : 'Quiero arrepentirme de la compra'}
      </Button>
    </form>
  )
}

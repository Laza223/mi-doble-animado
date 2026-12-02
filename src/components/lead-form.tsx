'use client'

import { useActionState } from 'react'
import { submitLead, type LeadState } from '@/app/actions'
import { Doble } from './doble'
import { Button } from './ui'
import { useSource } from './use-source'

/**
 * El formulario que junta mails. `id` distingue cada copia en la página (hero, precio, final).
 * Sobre banda oscura el botón se invierte para seguir siendo el único relleno a la vista.
 */
export function LeadForm({ id, cta, note, onDark = false }: { id: string; cta: string; note: string; onDark?: boolean }) {
  const [state, action, pending] = useActionState<LeadState, FormData>(submitLead, {})
  const source = useSource()

  if (state.ok) {
    return (
      <div role="status" className={`flex items-center gap-3 rounded-2xl border-2 p-4 ${onDark ? 'border-sky bg-ink text-white' : 'border-ink bg-white shadow-sticker'}`}>
        <Doble pose="celebra" className="w-16 shrink-0" />
        <p>
          <span className="block font-display text-xl leading-tight font-extrabold">Listo, quedaste anotado.</span>
          <span className={onDark ? 'text-sky' : 'text-ink/75'}>Te aviso por mail cuando se abra la venta.</span>
        </p>
      </div>
    )
  }

  const emailId = `${id}-email`
  const helpId = `${id}-ayuda`
  return (
    <form action={action} className="grid gap-3" noValidate>
      <input type="hidden" name="de" value={source} />
      {/* Campo trampa para bots: fuera de la vista y del teclado. */}
      <input type="text" name="sitio" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <label htmlFor={emailId} className="sr-only">
        Tu mail
      </label>
      <input
        id={emailId}
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        required
        defaultValue={state.email}
        placeholder="tu@mail.com"
        aria-describedby={helpId}
        aria-invalid={state.error ? true : undefined}
        className="min-h-12 w-full rounded-xl border-2 border-ink bg-white px-4 text-lg text-ink placeholder:text-ink/40 focus:outline-none"
      />
      <Button type="submit" disabled={pending} variant={onDark ? 'action-on-dark' : 'action'} className="w-full">
        {pending ? 'Guardando…' : cta}
      </Button>
      {state.error ? (
        <p role="alert" className={`text-sm font-semibold ${onDark ? 'text-white' : 'text-stop'}`}>
          {state.error}
        </p>
      ) : null}
      <p id={helpId} className={`text-sm ${onDark ? 'text-sky' : 'text-ink/70'}`}>
        {note}
      </p>
    </form>
  )
}

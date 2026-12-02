import Link from 'next/link'
import type { ComponentProps, ReactNode } from 'react'

// Piezas visuales compartidas. El relleno `action` es SOLO para el botón que pide algo (dejar el mail,
// comprar, pagar): uno por pantalla. Sobre banda oscura se invierte (`action-on-dark`). Todo lo demás
// es `secondary` (contorno). Mínimo 48 px de alto para el pulgar.

const buttonBase =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 px-5 py-2 text-center font-display text-lg font-bold leading-tight transition-[transform,box-shadow,background-color] duration-100 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:pointer-events-none disabled:border-neutral disabled:bg-neutral disabled:text-ink/60 disabled:shadow-none'

const variants = {
  action: 'border-ink bg-action text-white shadow-sticker hover:bg-action-dark',
  'action-on-dark': 'border-sky bg-sky text-ink shadow-sticker-mid hover:bg-white',
  secondary: 'border-ink bg-white text-ink shadow-sticker-sm hover:bg-tint',
} as const

export type ButtonVariant = keyof typeof variants

export function ButtonLink({ variant = 'action', className = '', ...props }: ComponentProps<typeof Link> & { variant?: ButtonVariant }) {
  return <Link className={`${buttonBase} ${variants[variant]} ${className}`} {...props} />
}

export function Button({ variant = 'action', className = '', ...props }: ComponentProps<'button'> & { variant?: ButtonVariant }) {
  return <button className={`${buttonBase} ${variants[variant]} ${className}`} {...props} />
}

/** Título de sección. `accent` es la palabra resaltada (en `mid`: acompaña, no pide). */
export function SectionTitle({ eyebrow, children, id, onDark = false }: { eyebrow?: string; children: ReactNode; id?: string; onDark?: boolean }) {
  return (
    <div className="mb-6">
      {eyebrow ? <p className={`mb-2 text-sm font-bold tracking-widest uppercase ${onDark ? 'text-mid' : 'text-ink/60'}`}>{eyebrow}</p> : null}
      <h2 id={id} className="font-display text-[2rem] leading-[1.05] font-extrabold tracking-tight text-balance">
        {children}
      </h2>
    </div>
  )
}

/** Tarjeta "figurita": borde en ink y sombra dura. */
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border-2 border-ink bg-white p-5 shadow-sticker ${className}`}>{children}</div>
}

/** Mensaje de estado: `ok` listo, `wait` pendiente, `stop` error. */
export function Notice({ tone, title, children }: { tone: 'ok' | 'wait' | 'stop'; title: string; children?: ReactNode }) {
  const styles = {
    ok: 'border-ok bg-ok-soft',
    wait: 'border-mid bg-tint',
    stop: 'border-stop bg-stop-soft',
  }[tone]
  return (
    <div role={tone === 'stop' ? 'alert' : 'status'} className={`rounded-xl border-2 border-l-8 p-4 text-ink ${styles}`}>
      <p className="font-display text-lg leading-tight font-bold">{title}</p>
      {children ? <div className="mt-1 text-ink/75">{children}</div> : null}
    </div>
  )
}

export function Wordmark({ onDark = false }: { onDark?: boolean }) {
  return (
    <Link href="/" className="inline-flex min-h-11 items-center gap-[0.3em] font-display text-xl font-extrabold tracking-tight">
      Mi Doble <span className={onDark ? 'text-sky' : 'text-mid'}>Animado</span>
    </Link>
  )
}

import type { AccountSource } from './source'

// Datos públicos de la marca. Lo que todavía no está definido (mail de contacto) sale de variables de
// entorno y, si falta, no se muestra: nunca un link roto ni un dato inventado en la landing.

export const BRAND = 'Mi Doble Animado'

/** La línea de requisito que va pegada a cada botón de compra (BRIEF.md, textual). */
export const REQUIREMENT = 'Requiere PC y Claude Code (plan pago de Anthropic)'

export type PoseName = 'normal' | 'presenta' | 'senala_arriba' | 'piensa' | 'sorpresa' | 'celebra' | 'pulgar' | 'miedo'

export type Account = {
  source: AccountSource
  name: string
  handle: string
  url: string
  topic: string
  /** Colores de la cuenta (de su `perfil.md`): se usan SOLO adentro de su tarjeta. */
  colors: { bg: string; accent: string; text: string }
  pose: PoseName
}

export const ACCOUNTS: readonly Account[] = [
  {
    source: 'futbol',
    name: 'Dato y Gol',
    handle: '@datoygol.ar',
    url: 'https://www.instagram.com/datoygol.ar/',
    topic: 'Fútbol con datos',
    colors: { bg: '#0B1510', accent: '#FFD23F', text: '#FFFFFF' },
    pose: 'celebra',
  },
  {
    source: 'marcas',
    name: 'Detrás de la Marca',
    handle: '@detrasdelamarca.ar',
    url: 'https://www.instagram.com/detrasdelamarca.ar/',
    topic: 'Marcas argentinas',
    colors: { bg: '#14213D', accent: '#FF7A1A', text: '#FFFFFF' },
    pose: 'piensa',
  },
  {
    source: 'terror',
    name: 'No Apagues la Luz',
    handle: '@noapagueslaluz.ar',
    url: 'https://www.instagram.com/noapagueslaluz.ar/',
    topic: 'Historias de terror',
    colors: { bg: '#0A0A0A', accent: '#FFC930', text: '#F2EDE4' },
    pose: 'miedo',
  },
]

export function accountBySource(source: string): Account | null {
  return ACCOUNTS.find((a) => a.source === source) ?? null
}

type Env = Record<string, string | undefined>

/** El botón de compra se prende con `SALES_OPEN=true`, sin tocar código. Cualquier otro valor: apagado. */
export function isSalesOpen(env: Env = process.env): boolean {
  return env.SALES_OPEN?.trim().toLowerCase() === 'true'
}

/** Mail de contacto público (`CONTACT_EMAIL`), o `null` si todavía no hay uno. */
export function contactEmail(env: Env = process.env): string | null {
  const value = env.CONTACT_EMAIL?.trim() ?? ''
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) ? value : null
}

import type { AccountSource } from '@/lib/source'

// LA PRUEBA DE LA LANDING SE CARGA ACÁ. Nada de esto se inventa: si no está cargado, no se muestra.
//
// Cuando una cuenta publique un reel:
//   1. Poné el .mp4 (vertical, liviano: 720 px de ancho, menos de 4 MB) y su portada .jpg en `public/reels/`.
//   2. Agregá una entrada en REELS con la cuenta, el título, los archivos y el link al reel en Instagram.
// La tarjeta de esa cuenta pasa sola de "Primer video en camino" al reproductor.
//
// Cuando quieras mostrar números de una cuenta, cargalos en STATS con la fecha en que los miraste.
// Se muestran con esa fecha ("al 15/12"), así nunca quedan como un número viejo que parece actual.

export type Reel = {
  account: AccountSource
  /** La pregunta de la portada. */
  title: string
  /** Ruta dentro de `public/`, ej. `/reels/futbol-001.mp4`. */
  video: string
  poster: string
  /** Link al reel publicado en Instagram. */
  instagramUrl: string
}

export type AccountStats = {
  followers: number
  /** Suma de vistas de los reels publicados. */
  views: number
  /** Fecha en que se miraron los números, ej. `15/12/2026`. */
  asOf: string
}

export const REELS: readonly Reel[] = []

export const STATS: Partial<Record<AccountSource, AccountStats>> = {}

export function reelFor(account: AccountSource): Reel | null {
  return REELS.find((r) => r.account === account) ?? null
}

import { unstable_cache } from 'next/cache'
import { launchSlotsLeft, priceCentsFor } from '@/lib/products'
import { isSalesOpen } from '@/lib/site'
import { countApprovedOrders } from '@/server/orders'

// Lo que la landing necesita saber de las ventas. El conteo se cachea un minuto para que la página
// siga siendo estática y rápida; el precio que se COBRA nunca sale de acá sino de `createOrder`,
// que cuenta en el momento.

const cachedApprovedCount = unstable_cache(() => countApprovedOrders(), ['approved-orders'], { revalidate: 60 })

export type Offer = {
  salesOpen: boolean
  /** El precio vigente, en centavos. */
  priceCents: number
  /** `true` mientras quedan accesos de lanzamiento. */
  launch: boolean
  /** Accesos de lanzamiento que quedan, o `null` con las ventas apagadas (no hay contador que mostrar). */
  slotsLeft: number | null
}

export async function getOffer(): Promise<Offer> {
  if (!isSalesOpen()) return { salesOpen: false, priceCents: priceCentsFor(0), launch: true, slotsLeft: null }
  const approved = await cachedApprovedCount()
  const slotsLeft = launchSlotsLeft(approved)
  return { salesOpen: true, priceCents: priceCentsFor(approved), launch: slotsLeft > 0, slotsLeft }
}

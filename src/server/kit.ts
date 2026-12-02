import { db, KIT_BUCKET } from '@/server/supabase'

// Los dos archivos del kit, en el bucket privado `kit`. Se bajan solo con un link firmado de vida corta
// que arma el servidor después de comprobar el pedido aprobado. Cada pedido de link queda en `downloads`.

export const KIT_FILES = {
  zip: { path: 'mi-doble-animado.zip', downloadName: 'mi-doble-animado.zip', label: 'la carpeta (ZIP)' },
  pdf: { path: 'mi-doble-animado-metodo.pdf', downloadName: 'mi-doble-animado-metodo.pdf', label: 'el método (PDF)' },
} as const

export type KitFile = keyof typeof KIT_FILES

export function isKitFile(value: unknown): value is KitFile {
  return value === 'zip' || value === 'pdf'
}

/** Cuánto vive el link firmado: alcanza para que el navegador arranque la descarga y no sirve para compartirlo. */
const SIGNED_URL_TTL_SECONDS = 60

/** Link firmado al archivo, o `null` si el archivo todavía no está subido al bucket. */
export async function signedKitUrl(file: KitFile): Promise<string | null> {
  const { path, downloadName } = KIT_FILES[file]
  const { data, error } = await db().storage.from(KIT_BUCKET).createSignedUrl(path, SIGNED_URL_TTL_SECONDS, { download: downloadName })
  if (error || !data?.signedUrl) return null
  return data.signedUrl
}

/** Comprobante de entrega: qué archivo pidió qué pedido, con fecha. */
export async function recordDownload(orderId: string, file: KitFile): Promise<void> {
  const { error } = await db().from('downloads').insert({ order_id: orderId, file })
  if (error) throw new Error(`No se pudo registrar la descarga: ${error.message}`)
}

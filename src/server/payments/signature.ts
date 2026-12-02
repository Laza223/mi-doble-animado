import { createHmac, timingSafeEqual } from 'node:crypto'

// Copiado tal cual de reel-al-toque (src/server/payments/signature.ts).
// Firma del webhook de Mercado Pago (HMAC-SHA256 hex). Manifiesto: `id:{data.id};request-id:{x-request-id};ts:{ts};`.
// Una sola clave y siempre falla cerrado: sin clave, headers o formato → false (también en dev, sin bypass).

/** Seis horas: MP reintenta cada 15 min y espacia; esto solo corta el replay indefinido. */
const TOLERANCE_MS = 6 * 60 * 60 * 1000

export type VerifyMpSignatureInput = {
  xSignature: string | null
  xRequestId: string | null
  dataId: string | null
  secret: string | undefined
  now?: number
}

export function verifyMpSignature({ xSignature, xRequestId, dataId, secret, now = Date.now() }: VerifyMpSignatureInput): boolean {
  if (!secret || !xSignature || !xRequestId || !dataId) return false
  let ts = ''
  let v1 = ''
  for (const part of xSignature.split(',')) {
    const [key, val] = part.split('=')
    if (key?.trim() === 'ts') ts = val?.trim() ?? ''
    else if (key?.trim() === 'v1') v1 = val?.trim() ?? ''
  }
  if (!ts || !v1) return false

  // MP pasa a minúsculas los ids alfanuméricos al armar el manifiesto.
  const manifest = `id:${dataId.toLowerCase()};request-id:${xRequestId};ts:${ts};`
  const expected = Buffer.from(createHmac('sha256', secret).update(manifest).digest('hex'))
  const received = Buffer.from(v1)
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return false

  // `ts` ilegible no se acepta (acá la firma es lo único que ata el aviso a MP). Segundos o milisegundos.
  const raw = Number(ts)
  if (!Number.isFinite(raw) || raw <= 0) return false
  const emittedMs = raw < 1e12 ? raw * 1000 : raw
  return now - emittedMs <= TOLERANCE_MS
}

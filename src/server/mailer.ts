import { logger } from '@/server/logger'

// Mails con Resend por su API REST (sin SDK). Resend necesita un dominio propio verificado, que todavía
// no hay (decisión de Lazar, 2026-12-02: vender sin mail hasta tenerlo). Sin RESEND_API_KEY o MAIL_FROM:
// - fuera de producción el mail se "manda" a la consola (para probar el recorrido);
// - en producción el mail queda APAGADO (`disabled`): no es una falla, así el webhook no pide reintentos
//   eternos. El comprador vuelve solo a su descarga y, si la pierde, la recupera en /recuperar.

export type MailResult = 'sent' | 'logged' | 'disabled' | 'failed'

export type Mail = { to: string; subject: string; html: string; text: string; idempotencyKey: string }

export async function sendMail(mail: Mail, env: Record<string, string | undefined> = process.env): Promise<MailResult> {
  const key = env.RESEND_API_KEY?.trim()
  const from = env.MAIL_FROM?.trim()
  if (!key || !from) {
    if (env.NODE_ENV === 'production') {
      logger.warn('mail.disabled', { subject: mail.subject })
      return 'disabled'
    }
    console.info(`\n[mail de desarrollo] Para: ${mail.to}\nAsunto: ${mail.subject}\n\n${mail.text}\n`)
    return 'logged'
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': mail.idempotencyKey },
      body: JSON.stringify({ from, to: [mail.to], subject: mail.subject, html: mail.html, text: mail.text }),
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) {
      logger.error('mail.failed', { status: res.status, subject: mail.subject })
      return 'failed'
    }
    return 'sent'
  } catch (err) {
    logger.error('mail.failed', { error: err instanceof Error ? err.name : 'error', subject: mail.subject })
    return 'failed'
  }
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c)
}

export type OperatorAlert = {
  kind: 'double_charge' | 'amount_mismatch'
  orderId: string
  customerEmail: string
  productName: string
  mpOrderId: string
  firstMpOrderId: string | null
  amountCents: number
}

/** Aviso a quien opera (`OPERATOR_EMAIL`): un pago que hay que resolver a mano en Mercado Pago. */
export function operatorAlertMail(to: string, a: OperatorAlert): Mail {
  const pesos = `$${new Intl.NumberFormat('es-AR').format(a.amountCents / 100)}`
  const double = a.kind === 'double_charge'
  const subject = double ? `Doble cobro: devolvé el cobro ${a.mpOrderId}` : `Pago con monto distinto: revisá el cobro ${a.mpOrderId}`
  const lines = double
    ? [
        'Un cliente pagó dos veces la misma compra. Ya estaba aprobada con el primer pago.',
        `Order de Mercado Pago a devolver: ${a.mpOrderId} (${pesos})`,
        `Order que aprobó el pedido: ${a.firstMpOrderId ?? '-'}`,
      ]
    : [
        'Mercado Pago aprobó un pago cuyo monto no coincide con el del pedido, así que la descarga NO se abrió.',
        `Order de Mercado Pago: ${a.mpOrderId} (${pesos})`,
        'Revisalo en Mercado Pago: devolvelo o aprobá el pedido a mano.',
      ]
  const text = [
    ...lines,
    `Pedido: ${a.orderId} (${a.productName})`,
    `Cliente: ${a.customerEmail}`,
    '',
    'Se resuelve desde la actividad de Mercado Pago, buscando el pedido o ese id de order.',
  ].join('\n')
  const html = `<pre style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;white-space:pre-wrap">${escapeHtml(text)}</pre>`
  return { to, subject, html, text, idempotencyKey: `alert-${a.kind}-${a.mpOrderId}` }
}

export function downloadLinkMail(input: { to: string; orderId: string; link: string }): Mail {
  const subject = 'Mi Doble Animado: acá está tu descarga'
  const text = [
    '¡Gracias por tu compra!',
    '',
    'Ya podés bajar Mi Doble Animado: la carpeta (ZIP) y el método (PDF).',
    '',
    `Entrá acá: ${input.link}`,
    '',
    'Guardá este mail: es el acceso a tu descarga. No lo compartas.',
  ].join('\n')
  const link = escapeHtml(input.link)
  const html = `<!doctype html><html lang="es-AR"><body style="margin:0;background:#eef2fb;font-family:Arial,sans-serif;color:#0f1c30">
<div style="max-width:480px;margin:0 auto;padding:32px 20px">
<p style="font-size:20px;font-weight:bold;margin:0 0 24px">Mi Doble <span style="color:#668dc0">Animado</span></p>
<h1 style="font-size:24px;margin:0 0 12px">¡Gracias por tu compra!</h1>
<p style="font-size:16px;line-height:1.5;margin:0 0 24px">Ya podés bajar la carpeta (ZIP) y el método (PDF).</p>
<a href="${link}" style="display:inline-block;background:#304a6e;color:#fff;text-decoration:none;font-weight:bold;font-size:18px;padding:14px 22px;border-radius:12px">Ir a mi descarga</a>
<p style="font-size:13px;line-height:1.5;color:#4a5568;margin:24px 0 0">Guardá este mail: es el acceso a tu descarga. No lo compartas.</p>
</div></body></html>`
  return { to: input.to, subject, html, text, idempotencyKey: `download-link-${input.orderId}` }
}

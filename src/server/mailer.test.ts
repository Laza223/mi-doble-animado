import { afterEach, describe, expect, it, vi } from 'vitest'
import { downloadLinkMail, sendMail } from './mailer'

const mail = downloadLinkMail({ to: 'a@b.com', orderId: '11111111-1111-4111-8111-111111111111', link: 'https://x.app/descarga/<token>' })

afterEach(() => vi.restoreAllMocks())

describe('mails sin dominio', () => {
  it('en producción sin Resend el mail queda apagado, no falla (el webhook no reintenta para siempre)', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    expect(await sendMail(mail, { NODE_ENV: 'production' })).toBe('disabled')
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('fuera de producción se muestra en la consola', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => {})
    expect(await sendMail(mail, { NODE_ENV: 'development' })).toBe('logged')
  })

  it('el link del mail va escapado en el HTML', () => {
    expect(mail.html).toContain('&lt;token&gt;')
    expect(mail.html).not.toContain('<token>')
  })
})

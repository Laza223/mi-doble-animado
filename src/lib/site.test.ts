import { describe, expect, it } from 'vitest'
import { accountBySource, ACCOUNTS, contactEmail, isSalesOpen } from './site'
import { ACCOUNT_SOURCES } from './source'

describe('botón de compra', () => {
  it('está apagado salvo que SALES_OPEN sea exactamente true', () => {
    expect(isSalesOpen({})).toBe(false)
    expect(isSalesOpen({ SALES_OPEN: '' })).toBe(false)
    expect(isSalesOpen({ SALES_OPEN: 'false' })).toBe(false)
    expect(isSalesOpen({ SALES_OPEN: '1' })).toBe(false)
    expect(isSalesOpen({ SALES_OPEN: 'true' })).toBe(true)
    expect(isSalesOpen({ SALES_OPEN: ' TRUE ' })).toBe(true)
  })
})

describe('cuentas', () => {
  it('hay una cuenta por cada marca de ?de=', () => {
    expect(ACCOUNTS.map((a) => a.source).sort()).toEqual([...ACCOUNT_SOURCES].sort())
    expect(accountBySource('terror')?.handle).toBe('@noapagueslaluz.ar')
    expect(accountBySource('directo')).toBeNull()
  })
})

describe('mail de contacto', () => {
  it('no se muestra si falta o está mal escrito', () => {
    expect(contactEmail({})).toBeNull()
    expect(contactEmail({ CONTACT_EMAIL: 'hola' })).toBeNull()
    expect(contactEmail({ CONTACT_EMAIL: ' hola@midoble.com ' })).toBe('hola@midoble.com')
  })
})

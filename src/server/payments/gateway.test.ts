import { describe, expect, it } from 'vitest'
import { getPaymentGateway, isFakeCheckoutEnabled } from './gateway'

describe('getPaymentGateway', () => {
  it('en desarrollo sin configurar usa el falso', () => {
    expect(getPaymentGateway({ NODE_ENV: 'development' }).name).toBe('fake')
    expect(isFakeCheckoutEnabled({ NODE_ENV: 'development' })).toBe(true)
  })

  it('en producción nunca usa el falso', () => {
    expect(() => getPaymentGateway({ NODE_ENV: 'production', APP_URL: 'https://x.app' })).toThrow(/PAYMENT_GATEWAY/)
    expect(() => getPaymentGateway({ NODE_ENV: 'production', APP_URL: 'https://x.app', PAYMENT_GATEWAY: 'fake' })).toThrow(/no se permite/)
    expect(isFakeCheckoutEnabled({ NODE_ENV: 'production' })).toBe(false)
    expect(isFakeCheckoutEnabled({ NODE_ENV: 'production', PAYMENT_GATEWAY: 'fake' })).toBe(false)
  })

  it('con Mercado Pago apaga el checkout falso y exige el token', () => {
    expect(isFakeCheckoutEnabled({ NODE_ENV: 'development', PAYMENT_GATEWAY: 'mercadopago' })).toBe(false)
    expect(() => getPaymentGateway({ NODE_ENV: 'development', PAYMENT_GATEWAY: 'mercadopago' })).toThrow(/MP_ACCESS_TOKEN/)
    expect(getPaymentGateway({ NODE_ENV: 'production', APP_URL: 'https://x.app', PAYMENT_GATEWAY: 'mercadopago', MP_ACCESS_TOKEN: 't' }).name).toBe('mercadopago')
  })

  it('en producción exige APP_URL', () => {
    expect(() => getPaymentGateway({ NODE_ENV: 'production', PAYMENT_GATEWAY: 'mercadopago', MP_ACCESS_TOKEN: 't' })).toThrow(/APP_URL/)
  })
})

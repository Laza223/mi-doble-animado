import { createHmac } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { verifyMpSignature } from './signature'

const secret = 'clave-de-prueba'
const NOW = Date.UTC(2026, 9, 29, 12, 0, 0)

function sign(dataId: string, requestId: string, ts: string, key = secret): string {
  const v1 = createHmac('sha256', key).update(`id:${dataId.toLowerCase()};request-id:${requestId};ts:${ts};`).digest('hex')
  return `ts=${ts},v1=${v1}`
}
const verify = (over: Partial<Parameters<typeof verifyMpSignature>[0]> = {}) =>
  verifyMpSignature({ xSignature: sign('123456', 'req-1', String(NOW)), xRequestId: 'req-1', dataId: '123456', secret, now: NOW, ...over })

describe('verifyMpSignature', () => {
  it('acepta una firma válida', () => {
    expect(verify()).toBe(true)
  })

  it('rechaza un data.id alterado', () => {
    expect(verify({ dataId: '123457' })).toBe(false)
  })

  it('rechaza un ts alterado', () => {
    const v1 = sign('123456', 'req-1', String(NOW)).split('v1=')[1]!
    expect(verify({ xSignature: `ts=${NOW + 1},v1=${v1}` })).toBe(false)
  })

  it('rechaza una clave equivocada o sin clave', () => {
    expect(verify({ secret: 'otra' })).toBe(false)
    expect(verify({ secret: undefined })).toBe(false)
    expect(verify({ secret: '' })).toBe(false)
  })

  it('rechaza si faltan headers o data.id', () => {
    expect(verify({ xSignature: null })).toBe(false)
    expect(verify({ xRequestId: null })).toBe(false)
    expect(verify({ dataId: null })).toBe(false)
    expect(verify({ xSignature: 'basura' })).toBe(false)
  })

  it('rechaza un ts de hace 7 horas, en ms y en s', () => {
    const old = NOW - 7 * 3_600_000
    expect(verify({ xSignature: sign('123456', 'req-1', String(old)) })).toBe(false)
    expect(verify({ xSignature: sign('123456', 'req-1', String(Math.floor(old / 1000))) })).toBe(false)
  })

  it('acepta un ts de hace 1 hora en segundos', () => {
    const recent = Math.floor((NOW - 3_600_000) / 1000)
    expect(verify({ xSignature: sign('123456', 'req-1', String(recent)) })).toBe(true)
  })

  it('un data.id alfanumérico en mayúsculas se firma en minúsculas', () => {
    expect(verify({ dataId: 'ORD01ABC', xSignature: sign('ord01abc', 'req-1', String(NOW)) })).toBe(true)
  })
})

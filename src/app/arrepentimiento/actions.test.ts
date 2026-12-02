import { beforeEach, describe, expect, it, vi } from 'vitest'

const { findApprovedOrderByOperation, createWithdrawal } = vi.hoisted(() => ({
  findApprovedOrderByOperation: vi.fn(),
  createWithdrawal: vi.fn(),
}))
vi.mock('@/server/orders', () => ({ findApprovedOrderByOperation }))
vi.mock('@/server/withdrawals', () => ({ createWithdrawal }))

import { requestWithdrawal } from './actions'

const ORDER_ID = '11111111-1111-4111-8111-111111111111'
const form = (fields: Record<string, string>) => {
  const f = new FormData()
  for (const [k, v] of Object.entries(fields)) f.set(k, v)
  return f
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(console, 'info').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
  findApprovedOrderByOperation.mockResolvedValue(null)
  createWithdrawal.mockResolvedValue('ARR-ABC234')
})

describe('botón de arrepentimiento', () => {
  it('con la compra encontrada: la liga al pedido y devuelve el código', async () => {
    findApprovedOrderByOperation.mockResolvedValue({ id: ORDER_ID })
    const state = await requestWithdrawal({}, form({ email: ' Ana@Example.com ', operacion: '123 456', motivo: '  No era lo que esperaba ' }))
    expect(state).toEqual({ code: 'ARR-ABC234' })
    expect(findApprovedOrderByOperation).toHaveBeenCalledWith('123456', 'ana@example.com')
    expect(createWithdrawal).toHaveBeenCalledWith({ email: 'ana@example.com', operationId: '123456', orderId: ORDER_ID, reason: 'No era lo que esperaba' })
  })

  it('sin compra que coincida: igual lo registra (sin pedido) y da código', async () => {
    const state = await requestWithdrawal({}, form({ email: 'ana@example.com', operacion: '999' }))
    expect(state.code).toBe('ARR-ABC234')
    expect(createWithdrawal).toHaveBeenCalledWith(expect.objectContaining({ orderId: null, reason: null }))
  })

  it('datos mal escritos: avisa sin guardar y conserva lo escrito', async () => {
    const bad = await requestWithdrawal({}, form({ email: 'ana@', operacion: '123', motivo: 'x' }))
    expect(bad).toMatchObject({ error: expect.stringMatching(/mail/), email: 'ana@', operation: '123', reason: 'x' })
    expect((await requestWithdrawal({}, form({ email: 'ana@example.com', operacion: '' }))).error).toMatch(/número de operación/)
    expect(createWithdrawal).not.toHaveBeenCalled()
  })

  it('bot que completa el campo trampa: no guarda nada', async () => {
    const state = await requestWithdrawal({}, form({ sitio: 'spam', email: 'ana@example.com', operacion: '123' }))
    expect(state.code).toBeUndefined()
    expect(createWithdrawal).not.toHaveBeenCalled()
  })

  it('si la base falla: pide reintentar, no inventa un código', async () => {
    createWithdrawal.mockRejectedValue(new Error('caída'))
    const state = await requestWithdrawal({}, form({ email: 'ana@example.com', operacion: '123' }))
    expect(state.code).toBeUndefined()
    expect(state.error).toMatch(/Probá de nuevo/)
  })
})

describe('motivo', () => {
  it('saca caracteres nulos y no corta un emoji a la mitad', async () => {
    const motivo = 'a\u0000b' + '😀'.repeat(600)
    await requestWithdrawal({}, form({ email: 'ana@example.com', operacion: '1', motivo }))
    const reason = (createWithdrawal.mock.calls[0]![0] as { reason: string }).reason
    expect(reason.includes('\u0000')).toBe(false)
    expect(Array.from(reason)).toHaveLength(500)
    expect(reason.endsWith('😀')).toBe(true)
  })
})

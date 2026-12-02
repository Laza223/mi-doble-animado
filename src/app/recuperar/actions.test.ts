import { beforeEach, describe, expect, it, vi } from 'vitest'

const { findApprovedOrderByOperation, findRecoverableOrdersByEmail, fillOperationId, confirmGatewayPayment, getOrder, redirect } = vi.hoisted(() => ({
  findApprovedOrderByOperation: vi.fn(),
  findRecoverableOrdersByEmail: vi.fn(),
  fillOperationId: vi.fn(),
  confirmGatewayPayment: vi.fn(),
  getOrder: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`)
  }),
}))
vi.mock('next/navigation', () => ({ redirect }))
vi.mock('@/server/orders', () => ({ findApprovedOrderByOperation, findRecoverableOrdersByEmail, fillOperationId }))
vi.mock('@/server/payments/confirm', () => ({ confirmGatewayPayment }))
vi.mock('@/server/payments/gateway', () => ({ getPaymentGateway: () => ({ getOrder }) }))

import { recoverDownload } from './actions'

const TOKEN = 'b'.repeat(43)
const ORDER_ID = '11111111-1111-4111-8111-111111111111'
const MP_ORDER = 'ORDTST01KS5AJ6HTK2HRQ3XJ3C2JCKP9'
const form = (email: string, operacion: string) => {
  const f = new FormData()
  f.set('email', email)
  f.set('operacion', operacion)
  return f
}
const pending = { id: ORDER_ID, paymentStatus: 'pending', mpOrderId: MP_ORDER, paidMpOrderId: null }
const mpOrder = (status: string, operationId: string | null) => ({ mpOrderId: MP_ORDER, operationId, status, externalReference: ORDER_ID })

beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  findApprovedOrderByOperation.mockResolvedValue(null)
  findRecoverableOrdersByEmail.mockResolvedValue([])
  getOrder.mockResolvedValue(null)
})

describe('recuperar la descarga sin mail', () => {
  it('mail y número de una compra aprobada: lleva a su descarga', async () => {
    findApprovedOrderByOperation.mockResolvedValue({ accessToken: TOKEN })
    await expect(recoverDownload({}, form(' Ana@Example.com ', '123 456 789'))).rejects.toThrow(`REDIRECT:/descarga/${TOKEN}`)
    expect(findApprovedOrderByOperation).toHaveBeenCalledWith('123456789', 'ana@example.com')
  })

  it('mail sin pedidos pendientes: no consulta a Mercado Pago ni entrega nada', async () => {
    const state = await recoverDownload({}, form('otro@example.com', '123'))
    expect(state.error).toMatch(/No encontramos/)
    expect(findRecoverableOrdersByEmail).toHaveBeenCalledWith('otro@example.com')
    expect(getOrder).not.toHaveBeenCalled()
    expect(confirmGatewayPayment).not.toHaveBeenCalled()
  })

  it('pago que no se había aplicado: lo confirma contra Mercado Pago y lleva a la descarga', async () => {
    findRecoverableOrdersByEmail.mockResolvedValue([pending])
    getOrder.mockResolvedValue(mpOrder('approved', '123'))
    findApprovedOrderByOperation.mockResolvedValueOnce(null).mockResolvedValueOnce({ accessToken: TOKEN })
    await expect(recoverDownload({}, form('ana@example.com', '123'))).rejects.toThrow(`REDIRECT:/descarga/${TOKEN}`)
    expect(getOrder).toHaveBeenCalledWith(MP_ORDER)
    expect(confirmGatewayPayment).toHaveBeenCalledTimes(1)
  })

  it('el número no es el de su order en Mercado Pago: no aplica nada', async () => {
    findRecoverableOrdersByEmail.mockResolvedValue([pending])
    getOrder.mockResolvedValue(mpOrder('approved', '999'))
    const state = await recoverDownload({}, form('ana@example.com', '123'))
    expect(state.error).toMatch(/No encontramos/)
    expect(confirmGatewayPayment).not.toHaveBeenCalled()
  })

  it('compra aprobada sin número guardado: lo completa y lleva a la descarga', async () => {
    findRecoverableOrdersByEmail.mockResolvedValue([{ ...pending, paymentStatus: 'approved', paidMpOrderId: MP_ORDER }])
    getOrder.mockResolvedValue(mpOrder('approved', '123'))
    findApprovedOrderByOperation.mockResolvedValueOnce(null).mockResolvedValueOnce({ accessToken: TOKEN })
    await expect(recoverDownload({}, form('ana@example.com', '123'))).rejects.toThrow(`REDIRECT:/descarga/${TOKEN}`)
    expect(fillOperationId).toHaveBeenCalledWith(ORDER_ID, MP_ORDER, '123')
    expect(confirmGatewayPayment).not.toHaveBeenCalled()
  })

  it('pago rechazado: lo aplica pero no abre la descarga', async () => {
    findRecoverableOrdersByEmail.mockResolvedValue([pending])
    getOrder.mockResolvedValue(mpOrder('rejected', '123'))
    const state = await recoverDownload({}, form('ana@example.com', '123'))
    expect(state.error).toMatch(/No encontramos/)
  })

  it('datos mal escritos: avisa sin consultar nada', async () => {
    expect((await recoverDownload({}, form('ana@', '123'))).error).toBeTruthy()
    expect((await recoverDownload({}, form('ana@example.com', 'abc'))).error).toBeTruthy()
    expect(findApprovedOrderByOperation).not.toHaveBeenCalled()
  })

  it('si Mercado Pago o la base fallan: pide reintentar, no dice "no existe"', async () => {
    findApprovedOrderByOperation.mockRejectedValue(new Error('caída'))
    expect((await recoverDownload({}, form('ana@example.com', '123'))).error).toMatch(/Probá de nuevo/)
  })
})

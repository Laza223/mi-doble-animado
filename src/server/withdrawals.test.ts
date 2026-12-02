import { beforeEach, describe, expect, it, vi } from 'vitest'

type Result = { data?: unknown; error: { code: string; message: string } | null }

const { maybeSingle, insert } = vi.hoisted(() => ({ maybeSingle: vi.fn<() => Promise<Result>>(), insert: vi.fn<(row: unknown) => Promise<Result>>() }))
vi.mock('@/server/supabase', () => {
  const chain = { select: () => chain, eq: () => chain, maybeSingle, insert }
  return { db: () => ({ from: () => chain }) }
})

import { createWithdrawal, newWithdrawalCode } from './withdrawals'

const input = { email: 'ana@example.com', operationId: '123', orderId: null, reason: null }
const dup = (constraint: string) => ({ error: { code: '23505', message: `duplicate key value violates unique constraint "${constraint}"` } })

beforeEach(() => {
  vi.resetAllMocks()
  maybeSingle.mockResolvedValue({ data: null, error: null })
  insert.mockResolvedValue({ error: null })
})

describe('código de seguimiento', () => {
  it('tiene el formato ARR- y 6 caracteres sin 0, O, 1 ni I', () => {
    for (let i = 0; i < 200; i++) expect(newWithdrawalCode()).toMatch(/^ARR-[A-HJ-NP-Z2-9]{6}$/)
  })
})

describe('createWithdrawal', () => {
  it('pedido nuevo: inserta y devuelve el código', async () => {
    const code = await createWithdrawal(input)
    expect(code).toMatch(/^ARR-/)
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ code, email: 'ana@example.com', operation_id: '123' }))
  })

  it('ya hay uno abierto con ese mail y número: devuelve el mismo código sin insertar', async () => {
    maybeSingle.mockResolvedValue({ data: { code: 'ARR-AAAAAA' }, error: null })
    expect(await createWithdrawal(input)).toBe('ARR-AAAAAA')
    expect(insert).not.toHaveBeenCalled()
  })

  it('dos envíos a la vez: el que pierde devuelve el código del que ganó', async () => {
    maybeSingle.mockResolvedValueOnce({ data: null, error: null }).mockResolvedValueOnce({ data: { code: 'ARR-BBBBBB' }, error: null })
    insert.mockResolvedValue(dup('withdrawal_requests_open_unique'))
    expect(await createWithdrawal(input)).toBe('ARR-BBBBBB')
  })

  it('choque de código al azar: reintenta con otro', async () => {
    insert.mockResolvedValueOnce(dup('withdrawal_requests_code_key')).mockResolvedValueOnce({ error: null })
    expect(await createWithdrawal(input)).toMatch(/^ARR-/)
    expect(insert).toHaveBeenCalledTimes(2)
  })

  it('tres choques seguidos u otro error: falla en vez de inventar un código', async () => {
    insert.mockResolvedValue(dup('withdrawal_requests_code_key'))
    await expect(createWithdrawal(input)).rejects.toThrow(/código de seguimiento/)
    insert.mockResolvedValue({ error: { code: '23514', message: 'check constraint' } })
    await expect(createWithdrawal(input)).rejects.toThrow(/No se pudo guardar/)
  })
})

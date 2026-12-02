import { beforeEach, describe, expect, it, vi } from 'vitest'

const { saveLead, recordVisit } = vi.hoisted(() => ({ saveLead: vi.fn(), recordVisit: vi.fn() }))
vi.mock('@/server/leads', () => ({ saveLead, recordVisit }))

import { submitLead, trackVisit } from './actions'

function form(fields: Record<string, string>): FormData {
  const data = new FormData()
  for (const [k, v] of Object.entries(fields)) data.set(k, v)
  return data
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  saveLead.mockResolvedValue(undefined)
  recordVisit.mockResolvedValue(undefined)
})

describe('dejar el mail', () => {
  it('guarda el mail normalizado con la cuenta de la que vino', async () => {
    expect(await submitLead({}, form({ email: ' Ana@Example.com ', de: 'terror' }))).toEqual({ ok: true })
    expect(saveLead).toHaveBeenCalledWith({ email: 'ana@example.com', source: 'terror' })
  })

  it('sin marca o con una inventada queda como directo', async () => {
    await submitLead({}, form({ email: 'a@b.com' }))
    await submitLead({}, form({ email: 'c@d.com', de: 'politica' }))
    expect(saveLead).toHaveBeenNthCalledWith(1, { email: 'a@b.com', source: 'directo' })
    expect(saveLead).toHaveBeenNthCalledWith(2, { email: 'c@d.com', source: 'directo' })
  })

  it('un mail mal escrito no se guarda y vuelve con el texto para corregir', async () => {
    const state = await submitLead({}, form({ email: 'ana@', de: 'futbol' }))
    expect(state.ok).toBeUndefined()
    expect(state.error).toBeTruthy()
    expect(state.email).toBe('ana@')
    expect(saveLead).not.toHaveBeenCalled()
  })

  it('el campo trampa lleno (bot) responde listo y no guarda', async () => {
    expect(await submitLead({}, form({ email: 'bot@spam.com', sitio: 'http://spam' }))).toEqual({ ok: true })
    expect(saveLead).not.toHaveBeenCalled()
  })

  it('si la base falla, avisa en vez de decir que quedó anotado', async () => {
    saveLead.mockRejectedValue(new Error('base caída'))
    const state = await submitLead({}, form({ email: 'a@b.com' }))
    expect(state.ok).toBeUndefined()
    expect(state.error).toBeTruthy()
  })
})

describe('anotar la visita', () => {
  it('guarda solo una marca conocida y nunca rompe la página', async () => {
    await trackVisit('marcas')
    await trackVisit('<script>')
    expect(recordVisit).toHaveBeenNthCalledWith(1, 'marcas')
    expect(recordVisit).toHaveBeenNthCalledWith(2, 'directo')
    recordVisit.mockRejectedValue(new Error('base caída'))
    await expect(trackVisit('futbol')).resolves.toBeUndefined()
  })
})

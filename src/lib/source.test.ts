import { describe, expect, it } from 'vitest'
import { parseSource, sourceFromSearch } from './source'

describe('marca de la cuenta (?de=)', () => {
  it('acepta las tres cuentas', () => {
    expect(sourceFromSearch('?de=futbol')).toBe('futbol')
    expect(sourceFromSearch('?de=marcas')).toBe('marcas')
    expect(sourceFromSearch('?de=terror&utm_source=ig')).toBe('terror')
  })

  it('tolera mayúsculas y espacios', () => {
    expect(parseSource(' Terror ')).toBe('terror')
  })

  it('sin marca, vacía o inventada es "directo": nunca se guarda texto libre', () => {
    expect(sourceFromSearch('')).toBe('directo')
    expect(sourceFromSearch('?de=')).toBe('directo')
    expect(sourceFromSearch('?de=politica')).toBe('directo')
    expect(sourceFromSearch("?de=futbol'; drop table leads;--")).toBe('directo')
    expect(parseSource(null)).toBe('directo')
    expect(parseSource(42)).toBe('directo')
    expect(parseSource('directo')).toBe('directo')
  })
})

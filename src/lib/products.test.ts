import { describe, expect, it } from 'vitest'
import { formatArs } from './format'
import { LAUNCH_PRICE_CENTS, launchSlotsLeft, priceCentsFor, REGULAR_PRICE_CENTS } from './products'

describe('precio del kit', () => {
  it('los precios son los decididos: $29.900 y $49.900', () => {
    expect(formatArs(LAUNCH_PRICE_CENTS)).toBe('$29.900')
    expect(formatArs(REGULAR_PRICE_CENTS)).toBe('$49.900')
  })

  it('los primeros 30 accesos pagan lanzamiento; el 31 paga el precio regular', () => {
    expect(priceCentsFor(0)).toBe(LAUNCH_PRICE_CENTS)
    expect(priceCentsFor(29)).toBe(LAUNCH_PRICE_CENTS)
    expect(priceCentsFor(30)).toBe(REGULAR_PRICE_CENTS)
    expect(priceCentsFor(120)).toBe(REGULAR_PRICE_CENTS)
  })

  it('el contador sale de las ventas y nunca es negativo', () => {
    expect(launchSlotsLeft(0)).toBe(30)
    expect(launchSlotsLeft(7)).toBe(23)
    expect(launchSlotsLeft(30)).toBe(0)
    expect(launchSlotsLeft(45)).toBe(0)
    expect(launchSlotsLeft(-3)).toBe(30)
  })
})

import { makeFx } from '../test/fixtures'
import { FX_UNAVAILABLE_REASON, formatFxNote, fxRatesFrom, fxUpdatedAt } from './fxQuote'

describe('fxRatesFrom', () => {
  it('takes the tarjeta and oficial rates from the quote', () => {
    expect(fxRatesFrom(makeFx())).toEqual({ tarjeta: 1550, oficial: 1190 })
  })
})

describe('fxUpdatedAt', () => {
  it('returns the update time shared by both rates', () => {
    expect(fxUpdatedAt(makeFx())).toBe('2026-11-26T15:00:00Z')
  })

  it('returns the oldest update time when the rates differ', () => {
    const quote = makeFx({
      tarjeta: { rate: 1550, updatedAt: '2026-11-26T17:30:00Z' },
      oficial: { rate: 1190, updatedAt: '2026-11-26T14:00:00Z' },
    })
    expect(fxUpdatedAt(quote)).toBe('2026-11-26T14:00:00Z')
  })
})

describe('formatFxNote', () => {
  it('shows both rates and the quote time in Buenos Aires', () => {
    expect(formatFxNote({ tarjeta: 1550, oficial: 1190 }, '2026-11-26T17:30:00Z')).toBe(
      'Cotización: dólar tarjeta $ 1.550 · oficial $ 1.190 (cabotaje) · 26/11 14:30',
    )
  })

  it('pads day, month, hours and minutes', () => {
    expect(formatFxNote({ tarjeta: 1550.4, oficial: 1189.6 }, '2027-01-05T11:05:00Z')).toBe(
      'Cotización: dólar tarjeta $ 1.550 · oficial $ 1.190 (cabotaje) · 05/01 08:05',
    )
  })
})

describe('FX_UNAVAILABLE_REASON', () => {
  it('explains why pesos are disabled', () => {
    expect(FX_UNAVAILABLE_REASON).toBe('No pudimos obtener la cotización del dólar')
  })
})

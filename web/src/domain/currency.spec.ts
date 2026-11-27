import { makeFlight } from '../test/fixtures'
import { displayCurrency, formatPrice, isCurrencyCode, priceIn, selectableCurrency } from './currency'

const rates = { tarjeta: 1550, oficial: 1190 }
const domesticFlight = makeFlight({
  price: 100,
  arrival: { airport: 'COR', country: 'AR', at: '2027-03-06T08:00:00' },
})

describe('formatPrice', () => {
  it('formats USD and ARS with dot as thousands separator and a regular space', () => {
    expect(formatPrice(612, 'USD')).toBe('US$ 612')
    expect(formatPrice(1052, 'USD')).toBe('US$ 1.052')
    expect(formatPrice(948600, 'ARS')).toBe('$ 948.600')
  })
})

describe('priceIn', () => {
  it('adds extra dollars before converting', () => {
    expect(priceIn(makeFlight({ price: 520 }), 'USD', null, 70)).toBe(590)
    expect(priceIn(makeFlight({ price: 520 }), 'ARS', { tarjeta: 1550, oficial: 1190 }, 70)).toBe(914500)
  })

  it('rounds a fractional dollar total to whole dollars', () => {
    expect(priceIn(makeFlight({ price: 520 }), 'USD', null, 16.905)).toBe(537)
    expect(priceIn(makeFlight({ price: 520 }), 'ARS', null, 16.905)).toBe(537)
  })

  it('keeps USD price', () => {
    expect(priceIn(makeFlight({ price: 520 }), 'USD', rates)).toBe(520)
  })

  it('converts international flights with the tarjeta rate', () => {
    expect(priceIn(makeFlight({ price: 520 }), 'ARS', rates)).toBe(806000)
  })

  it('converts domestic flights with the oficial rate', () => {
    expect(priceIn(domesticFlight, 'ARS', rates)).toBe(119000)
  })

  it('falls back to the USD price without rates', () => {
    expect(priceIn(makeFlight({ price: 520 }), 'ARS', null)).toBe(520)
  })
})

describe('isCurrencyCode', () => {
  it('accepts only USD and ARS', () => {
    expect(isCurrencyCode('USD')).toBe(true)
    expect(isCurrencyCode('ARS')).toBe(true)
    expect(isCurrencyCode('EUR')).toBe(false)
  })
})

describe('displayCurrency', () => {
  it('keeps the requested currency when rates are known', () => {
    expect(displayCurrency('ARS', rates)).toBe('ARS')
    expect(displayCurrency('USD', rates)).toBe('USD')
  })

  it('shows dollars while rates are missing', () => {
    expect(displayCurrency('ARS', null)).toBe('USD')
  })
})

describe('selectableCurrency', () => {
  it('keeps the requested currency while the quote is available', () => {
    expect(selectableCurrency('ARS', false)).toBe('ARS')
  })

  it('falls back to dollars when the quote is unavailable', () => {
    expect(selectableCurrency('ARS', true)).toBe('USD')
    expect(selectableCurrency('USD', true)).toBe('USD')
  })
})

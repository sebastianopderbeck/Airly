import { makeFlight } from '../test/fixtures'
import { formatPrice, isCurrencyCode, priceIn } from './currency'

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

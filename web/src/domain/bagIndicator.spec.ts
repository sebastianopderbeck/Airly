import { BAG_LEGEND, bagIconStyle, bagIndicator, bagIndicatorLabel } from './bagIndicator'

const FEE_DETAIL = 'Tarifa publicada por la aerolínea · est.'
const MINIMUM_FEE_DETAIL = 'Tarifa mínima publicada por la aerolínea · est.'
const EXACT_FEE = { kind: 'fee', usd: 70, isMinimum: false } as const
const MINIMUM_FEE = { kind: 'fee', usd: 35, isMinimum: true } as const

describe('bagIndicator', () => {
  it('shows an included bag the same way with the filter off and on', () => {
    const included = { kind: 'included', title: 'Valija incluida', detail: 'Según la tarifa de la aerolínea · est.' }
    expect(bagIndicator({ kind: 'included' }, 'included', false, null, 'domestic')).toEqual(included)
    expect(bagIndicator({ kind: 'included' }, 'included', true, null, 'domestic')).toEqual(included)
  })

  it('shows a published fee beside the fare with the filter off', () => {
    expect(bagIndicator(EXACT_FEE, 'notIncluded', false, 'US$ 70', 'intercontinental')).toEqual({
      kind: 'fee',
      title: 'Valija +US$ 70',
      detail: FEE_DETAIL,
    })
  })

  it('shows a published fee inside the total with the filter on', () => {
    expect(bagIndicator(EXACT_FEE, 'notIncluded', true, 'US$ 70', 'intercontinental')).toEqual({
      kind: 'fee',
      title: 'Incluye valija +US$ 70',
      detail: FEE_DETAIL,
    })
  })

  it('formats the fee in pesos', () => {
    expect(bagIndicator(EXACT_FEE, 'notIncluded', true, '$ 108.500', 'intercontinental').title).toBe(
      'Incluye valija +$ 108.500',
    )
    expect(bagIndicator(EXACT_FEE, 'notIncluded', false, '$ 108.500', 'intercontinental').title).toBe(
      'Valija +$ 108.500',
    )
  })

  it('marks a minimum published fee as a floor with the filter off and on', () => {
    expect(bagIndicator(MINIMUM_FEE, 'notIncluded', false, 'US$ 35', 'regional')).toEqual({
      kind: 'fee',
      title: 'Valija desde +US$ 35',
      detail: MINIMUM_FEE_DETAIL,
    })
    expect(bagIndicator(MINIMUM_FEE, 'notIncluded', true, 'US$ 35', 'regional')).toEqual({
      kind: 'fee',
      title: 'Incluye valija desde +US$ 35',
      detail: MINIMUM_FEE_DETAIL,
    })
  })

  it('formats a minimum fee in pesos', () => {
    expect(bagIndicator(MINIMUM_FEE, 'notIncluded', false, '$ 54.250', 'regional').title).toBe('Valija desde +$ 54.250')
    expect(bagIndicator(MINIMUM_FEE, 'notIncluded', true, '$ 54.250', 'regional').title).toBe(
      'Incluye valija desde +$ 54.250',
    )
  })

  it('shows the generic estimate with the filter off and on', () => {
    expect(bagIndicator({ kind: 'generic', usd: 60 }, 'unknown', false, 'US$ 60', 'intercontinental')).toEqual({
      kind: 'generic',
      title: 'Valija ~+US$ 60',
      detail: 'Estimado genérico para vuelos intercontinentales',
    })
    expect(bagIndicator({ kind: 'generic', usd: 60 }, 'unknown', true, 'US$ 60', 'intercontinental')).toEqual({
      kind: 'generic',
      title: 'Incluye valija ~+US$ 60',
      detail: 'Estimado genérico para vuelos intercontinentales',
    })
    expect(bagIndicator({ kind: 'generic', usd: 60 }, 'unknown', true, '$ 93.000', 'intercontinental').title).toBe(
      'Incluye valija ~+$ 93.000',
    )
  })

  it('names the route type of the generic estimate', () => {
    const detailFor = (scope: 'domestic' | 'regional' | 'intercontinental'): string =>
      bagIndicator({ kind: 'generic', usd: 38 }, 'unknown', false, 'US$ 38', scope).detail
    expect(detailFor('domestic')).toBe('Estimado genérico para vuelos nacionales')
    expect(detailFor('regional')).toBe('Estimado genérico para vuelos regionales')
    expect(detailFor('intercontinental')).toBe('Estimado genérico para vuelos intercontinentales')
  })

  it('shows a bag known not to be included when its cost is unknown', () => {
    const notIncluded = { kind: 'notIncluded', title: 'Sin valija incluida', detail: 'Costo de la valija sin dato · est.' }
    expect(bagIndicator({ kind: 'unknown' }, 'notIncluded', false, null, 'regional')).toEqual(notIncluded)
    expect(bagIndicator({ kind: 'unknown' }, 'notIncluded', true, null, 'regional')).toEqual(notIncluded)
  })

  it('shows missing data for an unknown airline', () => {
    const unknown = { kind: 'unknown', title: 'Valija: sin dato', detail: 'No tenemos datos de esta aerolínea' }
    expect(bagIndicator({ kind: 'unknown' }, 'unknown', false, null, 'regional')).toEqual(unknown)
    expect(bagIndicator({ kind: 'unknown' }, 'unknown', true, null, 'regional')).toEqual(unknown)
  })

  it('falls back to the status when a fee has no label', () => {
    expect(bagIndicator(EXACT_FEE, 'notIncluded', true, null, 'intercontinental').kind).toBe('notIncluded')
    expect(bagIndicator({ kind: 'generic', usd: 60 }, 'unknown', true, null, 'intercontinental').kind).toBe('unknown')
  })
})

describe('bagIndicatorLabel', () => {
  it('joins both tooltip lines into the accessible name', () => {
    expect(bagIndicatorLabel({ kind: 'fee', title: 'Incluye valija +US$ 70', detail: FEE_DETAIL })).toBe(
      'Incluye valija +US$ 70. Tarifa publicada por la aerolínea · est.',
    )
  })
})

describe('bagIconStyle', () => {
  it('colors and marks the icon of each case', () => {
    expect(bagIconStyle('included')).toEqual({ tone: 'positive', mark: 'check', isDashed: false })
    expect(bagIconStyle('fee')).toEqual({ tone: 'warning', mark: 'plus', isDashed: false })
    expect(bagIconStyle('generic')).toEqual({ tone: 'warning', mark: 'plus', isDashed: true })
    expect(bagIconStyle('notIncluded')).toEqual({ tone: 'negative', mark: 'slash', isDashed: false })
    expect(bagIconStyle('unknown')).toEqual({ tone: 'neutral', mark: 'question', isDashed: false })
  })
})

describe('BAG_LEGEND', () => {
  it('lists the five cases in order', () => {
    expect(BAG_LEGEND).toEqual([
      { kind: 'included', label: 'incluida' },
      { kind: 'fee', label: 'se suma' },
      { kind: 'generic', label: 'estimado genérico' },
      { kind: 'notIncluded', label: 'no incluida' },
      { kind: 'unknown', label: 'sin dato' },
    ])
  })
})

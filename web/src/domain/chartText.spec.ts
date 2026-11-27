import { DAY_MARKS_LEGEND, barTooltip, chartFlagLabel, statsSummary } from './chartText'

describe('chart texts', () => {
  it('prefixes the cheapest flag with a star', () => {
    expect(chartFlagLabel(664, 'USD', true)).toBe('★ US$ 664')
    expect(chartFlagLabel(871, 'USD', false)).toBe('US$ 871')
  })

  it('joins the price and the day in the bar tooltip', () => {
    expect(barTooltip('2026-12-13', 1261, 'USD')).toBe('US$ 1.261 · Domingo 13 de diciembre')
  })

  it('summarizes the month in the current currency', () => {
    expect(statsSummary({ min: 664, average: 1130, max: 1655 }, 'USD')).toBe(
      'Mín US$ 664 · Promedio US$ 1.130 · Máx US$ 1.655',
    )
    expect(statsSummary({ min: 950000, average: 1000000, max: 1180000 }, 'ARS')).toBe(
      'Mín $ 950.000 · Promedio $ 1.000.000 · Máx $ 1.180.000',
    )
  })
})

describe('day marks legend', () => {
  it('explains the cheapest and fairest marks', () => {
    expect(DAY_MARKS_LEGEND).toBe('★ día más barato · ⚖ día con el vuelo más justo')
  })
})

import { chartTicks, compactAxisLabel } from './chartScale'

describe('chartTicks', () => {
  it('returns the minimum, the rounded middle and the maximum with their bar heights', () => {
    const ticks = chartTicks({ min: 664, max: 1655 })
    expect(ticks.map((tick) => tick.value)).toEqual([664, 1160, 1655])
    expect(ticks.map((tick) => tick.percent)).toEqual([15, expect.closeTo(57.5, 1), 100])
  })

  it('returns a single tick when every price is the same', () => {
    expect(chartTicks({ min: 800, max: 800 })).toEqual([{ value: 800, percent: 100 }])
  })
})

describe('compactAxisLabel', () => {
  it('writes dollars as plain numbers or thousands', () => {
    expect(compactAxisLabel(664, 'USD')).toBe('664')
    expect(compactAxisLabel(1261, 'USD')).toBe('1,26k')
    expect(compactAxisLabel(1000, 'USD')).toBe('1k')
  })

  it('writes pesos as thousands or millions', () => {
    expect(compactAxisLabel(950000, 'ARS')).toBe('950k')
    expect(compactAxisLabel(1180000, 'ARS')).toBe('1,18M')
  })
})

import { chartTicks, compactAxisLabel } from './chartScale'

describe('chartTicks', () => {
  it('returns the minimum, the rounded middle and the maximum with their bar heights and labels', () => {
    const ticks = chartTicks({ min: 664, max: 1655 })
    expect(ticks.map((tick) => tick.value)).toEqual([664, 1160, 1655])
    expect(ticks.map((tick) => tick.percent)).toEqual([15, expect.closeTo(57.5, 1), 100])
    expect(ticks.map((tick) => tick.label)).toEqual(['664', '1,16k', '1,66k'])
  })

  it('returns a single tick when every price is the same', () => {
    expect(chartTicks({ min: 800, max: 800 })).toEqual([{ value: 800, percent: 100, label: '800' }])
  })

  it('drops a middle tick that rounds onto the maximum', () => {
    expect(chartTicks({ min: 237, max: 238 }).map((tick) => tick.value)).toEqual([237, 238])
  })

  it('never repeats a label once the values are written on the axis', () => {
    const labels = (min: number, max: number): string[] => chartTicks({ min, max }).map((tick) => tick.label)
    expect(labels(237.5, 238)).toEqual(['238'])
    expect(labels(1261, 1263)).toEqual(['1,26k'])
    expect(labels(950001, 950003)).toEqual(['950k'])
  })
})

describe('compactAxisLabel', () => {
  it('writes amounts below a thousand as whole numbers', () => {
    expect(compactAxisLabel(664)).toBe('664')
    expect(compactAxisLabel(681.11)).toBe('681')
    expect(compactAxisLabel(536.905)).toBe('537')
  })

  it('writes dollars as plain numbers or thousands', () => {
    expect(compactAxisLabel(1261)).toBe('1,26k')
    expect(compactAxisLabel(1000)).toBe('1k')
  })

  it('writes pesos as thousands or millions', () => {
    expect(compactAxisLabel(950000)).toBe('950k')
    expect(compactAxisLabel(1180000)).toBe('1,18M')
  })
})

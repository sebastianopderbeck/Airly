import { buildDayViews } from './dayView'
import type { DayView, DayViewInput } from './dayView'
import type { DaySummary } from './monthPrices'
import { monthGrid } from './monthRange'

const summary = (date: string, state: DaySummary['state'], minPrice: number | null = null): DaySummary => ({
  date,
  state,
  minPrice,
  flights: [],
  unpricedFlights: [],
})

const summaries: DaySummary[] = [
  summary('2027-03-01', 'past'),
  summary('2027-03-06', 'ok', 520),
  summary('2027-03-07', 'ok', 640),
  summary('2027-03-08', 'error'),
  summary('2027-03-09', 'ok', 760),
  summary('2027-03-10', 'none'),
]

const input: DayViewInput = {
  summaries,
  thresholds: { low: 520, mid: 640 },
  range: { min: 520, max: 760 },
  cheapestDate: '2027-03-06',
  fairestDate: '2027-03-07',
  currency: 'USD',
  isLoading: false,
}

const viewOf = (views: DayView[], dayNumber: number): DayView | undefined =>
  views.find((view) => view.dayNumber === dayNumber)

describe('buildDayViews', () => {
  const views = buildDayViews(monthGrid('2027-03'), input)

  it('returns one view per grid cell with its day number and grid position', () => {
    expect(views).toHaveLength(31)
    expect(viewOf(views, 6)).toMatchObject({ date: '2027-03-06', dayNumber: 6, column: 5, row: 0 })
    expect(viewOf(views, 31)).toMatchObject({ date: '2027-03-31', column: 2, row: 4 })
  })

  it('marks the cheapest day and labels it with the price', () => {
    expect(viewOf(views, 6)).toMatchObject({
      state: 'ok',
      price: 520,
      level: 'low',
      isCheapest: true,
      label: 'Sábado 6 de marzo, US$ 520, el más barato',
    })
  })

  it('assigns the price level from the thresholds', () => {
    expect(viewOf(views, 7)?.level).toBe('mid')
    expect(viewOf(views, 9)?.level).toBe('high')
    expect(viewOf(views, 8)?.level).toBeNull()
  })

  it('scales the bar between the month minimum and maximum', () => {
    expect(viewOf(views, 6)?.barHeightPercent).toBe(15)
    expect(viewOf(views, 9)?.barHeightPercent).toBe(100)
    expect(viewOf(views, 10)?.barHeightPercent).toBe(4)
  })

  it('labels past, failed and empty days by their state', () => {
    expect(viewOf(views, 1)?.label).toBe('Lunes 1 de marzo, día pasado')
    expect(viewOf(views, 8)?.label).toBe('Lunes 8 de marzo, no se pudo consultar')
    expect(viewOf(views, 10)?.label).toBe('Miércoles 10 de marzo, sin vuelos con estos filtros')
  })

  it('treats a day missing from the summaries as a day without flights', () => {
    expect(viewOf(views, 20)).toMatchObject({ state: 'none', price: null, level: null, barHeightPercent: 4 })
  })

  it('formats the label in the chosen currency', () => {
    const pesos = buildDayViews(monthGrid('2027-03'), { ...input, currency: 'ARS', cheapestDate: null })
    expect(viewOf(pesos, 7)?.label).toBe('Domingo 7 de marzo, $ 640, vuelo más justo del mes')
  })

  it('keeps bars short when there is no price range', () => {
    const empty = buildDayViews(monthGrid('2027-03'), { ...input, summaries: [], range: null, thresholds: null })
    expect(empty.every((view) => view.barHeightPercent === 4)).toBe(true)
  })

  it('uses only the date as label and full-height bars while loading', () => {
    const loading = buildDayViews(monthGrid('2027-03'), { ...input, isLoading: true })
    expect(viewOf(loading, 6)).toMatchObject({ label: 'Sábado 6 de marzo', barHeightPercent: 100 })
  })

  it('marks the fairest day and adds it to the label', () => {
    expect(viewOf(views, 7)).toMatchObject({
      isFairest: true,
      label: 'Domingo 7 de marzo, US$ 640, vuelo más justo del mes',
    })
    expect(viewOf(views, 6)?.isFairest).toBe(false)
  })

  it('labels a day that is both the cheapest and the fairest', () => {
    const both = buildDayViews(monthGrid('2027-03'), { ...input, fairestDate: '2027-03-06' })
    expect(viewOf(both, 6)?.label).toBe('Sábado 6 de marzo, US$ 520, el más barato, vuelo más justo del mes')
  })

  it('marks no day when there is no fairest date', () => {
    const none = buildDayViews(monthGrid('2027-03'), { ...input, fairestDate: null })
    expect(none.some((view) => view.isFairest)).toBe(false)
  })

  it('does not mark the fairest day while loading', () => {
    const loading = buildDayViews(monthGrid('2027-03'), { ...input, isLoading: true })
    expect(viewOf(loading, 7)).toMatchObject({ label: 'Domingo 7 de marzo' })
  })

  it('builds the chart flag and tooltip texts for priced days only', () => {
    expect(viewOf(views, 6)).toMatchObject({ flagLabel: '★ US$ 520', tooltip: 'US$ 520 · Sábado 6 de marzo' })
    expect(viewOf(views, 7)).toMatchObject({ flagLabel: 'US$ 640', tooltip: 'US$ 640 · Domingo 7 de marzo' })
    expect(viewOf(views, 8)).toMatchObject({ flagLabel: null, tooltip: null })
    expect(viewOf(views, 10)).toMatchObject({ flagLabel: null, tooltip: null })
  })

  it('has no flag or tooltip while loading', () => {
    const loading = buildDayViews(monthGrid('2027-03'), { ...input, isLoading: true })
    expect(viewOf(loading, 6)).toMatchObject({ flagLabel: null, tooltip: null })
  })
})

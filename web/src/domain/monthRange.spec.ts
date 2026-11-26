import {
  WEEKDAY_HEADERS,
  adjacentMonth,
  allowedMonths,
  currentMonth,
  isAllowedMonth,
  monthGrid,
  monthLabel,
  shiftMonth,
} from './monthRange'

const today = new Date(2026, 10, 26)

describe('monthRange', () => {
  it('returns the current month', () => {
    expect(currentMonth(today)).toBe('2026-11')
  })

  it('lists 12 allowed months starting at the current one', () => {
    expect(allowedMonths(today)).toHaveLength(12)
    expect(allowedMonths(today)[0]).toBe('2026-11')
    expect(allowedMonths(today)[11]).toBe('2027-10')
  })

  it('checks allowed months', () => {
    expect(isAllowedMonth('2026-11', today)).toBe(true)
    expect(isAllowedMonth('2027-10', today)).toBe(true)
    expect(isAllowedMonth('2026-10', today)).toBe(false)
    expect(isAllowedMonth('2027-11', today)).toBe(false)
  })

  it('shifts months across years', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
    expect(shiftMonth('2027-01', -1)).toBe('2026-12')
    expect(shiftMonth('2027-03', 0)).toBe('2027-03')
  })

  it('labels months in Spanish', () => {
    expect(monthLabel('2027-03')).toBe('Marzo 2027')
  })

  it('lists Monday-first weekday headers', () => {
    expect(WEEKDAY_HEADERS.map((weekday) => weekday.initial)).toEqual(['L', 'M', 'M', 'J', 'V', 'S', 'D'])
    expect(WEEKDAY_HEADERS[0]?.name).toBe('Lunes')
    expect(WEEKDAY_HEADERS[6]?.name).toBe('Domingo')
  })

  it('builds a Monday-first grid', () => {
    const march = monthGrid('2027-03')
    expect(march).toHaveLength(31)
    expect(march[0]).toEqual({ date: '2027-03-01', column: 0, row: 0 })
    expect(march[30]).toEqual({ date: '2027-03-31', column: 2, row: 4 })
    expect(monthGrid('2027-04')[0]?.column).toBe(3)
    expect(monthGrid('2027-02')).toHaveLength(28)
  })

  it('returns the adjacent month only inside the allowed range', () => {
    expect(adjacentMonth('2027-03', 1, today)).toBe('2027-04')
    expect(adjacentMonth('2027-03', -1, today)).toBe('2027-02')
    expect(adjacentMonth('2026-12', -1, today)).toBe('2026-11')
    expect(adjacentMonth('2026-11', -1, today)).toBeNull()
    expect(adjacentMonth('2027-10', 1, today)).toBeNull()
  })
})

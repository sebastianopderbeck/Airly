import { calendarDays, isNavigationKey, navigationTarget, tabStopDate } from './calendarNavigation'
import type { DaySummary } from './monthPrices'
import { monthGrid } from './monthRange'

const past = (date: string): DaySummary => ({ date, state: 'past', minPrice: null, flights: [], unpricedFlights: [] })

const march = calendarDays(monthGrid('2027-03'), [past('2027-03-01'), past('2027-03-02'), past('2027-03-03')])

describe('calendarDays', () => {
  it('lists every day and only the non-past ones as selectable', () => {
    expect(march.dates).toHaveLength(31)
    expect(march.selectable[0]).toBe('2027-03-04')
    expect(march.selectable).toHaveLength(28)
  })
})

describe('tabStopDate', () => {
  it('keeps the selected day as the tab stop', () => {
    expect(tabStopDate(march, '2027-03-06')).toBe('2027-03-06')
  })

  it('falls back to the first non-past day', () => {
    expect(tabStopDate(march, null)).toBe('2027-03-04')
    expect(tabStopDate(march, '2027-03-02')).toBe('2027-03-04')
    expect(tabStopDate(march, '2027-04-06')).toBe('2027-03-04')
  })

  it('has no tab stop when every day is past', () => {
    const allPast = calendarDays(monthGrid('2027-03'), monthGrid('2027-03').map((cell) => past(cell.date)))
    expect(tabStopDate(allPast, null)).toBeNull()
  })
})

describe('isNavigationKey', () => {
  it('accepts arrows, Home and End in both views', () => {
    const keys = ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End']
    expect(keys.every((key) => isNavigationKey(key, 'calendar'))).toBe(true)
    expect(keys.every((key) => isNavigationKey(key, 'chart'))).toBe(true)
  })

  it('ignores other keys', () => {
    expect(isNavigationKey('Enter', 'calendar')).toBe(false)
    expect(isNavigationKey('a', 'chart')).toBe(false)
  })
})

describe('navigationTarget', () => {
  it('moves one day horizontally and one week vertically in the calendar', () => {
    expect(navigationTarget(march, 'calendar', 'ArrowRight', '2027-03-06')).toBe('2027-03-07')
    expect(navigationTarget(march, 'calendar', 'ArrowLeft', '2027-03-06')).toBe('2027-03-05')
    expect(navigationTarget(march, 'calendar', 'ArrowDown', '2027-03-06')).toBe('2027-03-13')
    expect(navigationTarget(march, 'calendar', 'ArrowUp', '2027-03-20')).toBe('2027-03-13')
  })

  it('moves one day with every arrow in the chart', () => {
    expect(navigationTarget(march, 'chart', 'ArrowDown', '2027-03-06')).toBe('2027-03-07')
    expect(navigationTarget(march, 'chart', 'ArrowUp', '2027-03-06')).toBe('2027-03-05')
  })

  it('goes to the first non-past day with Home and the last day with End', () => {
    expect(navigationTarget(march, 'calendar', 'Home', '2027-03-20')).toBe('2027-03-04')
    expect(navigationTarget(march, 'calendar', 'End', '2027-03-20')).toBe('2027-03-31')
  })

  it('never lands on a past day', () => {
    expect(navigationTarget(march, 'calendar', 'ArrowLeft', '2027-03-04')).toBeNull()
    expect(navigationTarget(march, 'calendar', 'ArrowUp', '2027-03-09')).toBeNull()
  })

  it('skips past days to the next selectable one in the same direction', () => {
    const gap = calendarDays(monthGrid('2027-03'), [past('2027-03-14')])
    expect(navigationTarget(gap, 'calendar', 'ArrowRight', '2027-03-13')).toBe('2027-03-15')
    expect(navigationTarget(gap, 'calendar', 'ArrowLeft', '2027-03-15')).toBe('2027-03-13')
    expect(navigationTarget(gap, 'calendar', 'ArrowUp', '2027-03-21')).toBe('2027-03-07')
  })

  it('stays put at the edges of the month', () => {
    expect(navigationTarget(march, 'calendar', 'ArrowRight', '2027-03-31')).toBeNull()
    expect(navigationTarget(march, 'calendar', 'ArrowDown', '2027-03-29')).toBeNull()
    expect(navigationTarget(march, 'calendar', 'End', '2027-03-31')).toBeNull()
  })

  it('returns null for keys that do not navigate', () => {
    expect(navigationTarget(march, 'calendar', 'Enter', '2027-03-06')).toBeNull()
  })
})

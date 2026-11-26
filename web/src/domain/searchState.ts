import type { CurrencyCode } from './currency'
import { isCurrencyCode } from './currency'
import { DEFAULT_FILTERS } from './flightFilters'
import type { FlightFilters } from './flightFilters'
import { currentMonth, isAllowedMonth } from './monthRange'
import { isStopsFilter } from './stopsFilter'

export type ViewMode = 'calendar' | 'chart'

export interface SearchState {
  from: string
  to: string | null
  month: string
  filters: FlightFilters
  view: ViewMode
  currency: CurrencyCode
  day: string | null
}

export const DEFAULT_ORIGIN = 'BUE'

const DEFAULT_VIEW: ViewMode = 'calendar'
const DEFAULT_CURRENCY: CurrencyCode = 'USD'
const PLACE_CODE = /^[A-Za-z]{3}$/
const MONTH_FORMAT = /^\d{4}-(0[1-9]|1[0-2])$/
const DAY_FORMAT = /^\d{4}-\d{2}-\d{2}$/

const isViewMode = (value: string): value is ViewMode => value === 'calendar' || value === 'chart'

const parsePlace = (value: string | null): string | null =>
  value !== null && PLACE_CODE.test(value) ? value.toUpperCase() : null

const parseMonthParam = (value: string | null, today: Date): string =>
  value !== null && MONTH_FORMAT.test(value) && isAllowedMonth(value, today) ? value : currentMonth(today)

const isRealDay = (value: string): boolean => {
  const [year = 0, month = 1, day = 1] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

const parseDayParam = (value: string | null, month: string): string | null =>
  value !== null && DAY_FORMAT.test(value) && value.startsWith(`${month}-`) && isRealDay(value) ? value : null

export const searchableDestination = (from: string, to: string | null): string | null =>
  to !== null && to !== from ? to : null

export const parseSearchState = (query: string, today: Date): SearchState => {
  const params = new URLSearchParams(query)
  const month = parseMonthParam(params.get('month'), today)
  const stops = params.get('stops') ?? ''
  const view = params.get('view') ?? ''
  const currency = params.get('cur') ?? ''
  return {
    from: parsePlace(params.get('from')) ?? DEFAULT_ORIGIN,
    to: parsePlace(params.get('to')),
    month,
    filters: {
      stops: isStopsFilter(stops) ? stops : DEFAULT_FILTERS.stops,
      bagIncluded: params.get('bag') === '1',
    },
    view: isViewMode(view) ? view : DEFAULT_VIEW,
    currency: isCurrencyCode(currency) ? currency : DEFAULT_CURRENCY,
    day: parseDayParam(params.get('day'), month),
  }
}

export const serializeSearchState = (state: SearchState): string => {
  const params = new URLSearchParams({ from: state.from })
  if (state.to !== null) params.set('to', state.to)
  params.set('month', state.month)
  params.set('stops', state.filters.stops)
  params.set('bag', state.filters.bagIncluded ? '1' : '0')
  params.set('view', state.view)
  params.set('cur', state.currency)
  if (state.day !== null) params.set('day', state.day)
  return params.toString()
}

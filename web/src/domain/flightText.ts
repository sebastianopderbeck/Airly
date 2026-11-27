import type { Flight } from '../api/types'
import type { DayState } from './monthPrices'

export const WEEKDAY_NAMES: readonly string[] = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
]

const MONTH_NAMES: readonly string[] = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
]

const MINUTES_PER_HOUR = 60
const MS_PER_DAY = 86_400_000

const toUtcDay = (at: string): number => {
  const [year = 0, month = 1, day = 1] = at.slice(0, 10).split('-').map(Number)
  return Date.UTC(year, month - 1, day)
}

export const formatTime = (at: string): string => at.slice(11, 16)

export const dayOffset = (departAt: string, arriveAt: string): number =>
  Math.round((toUtcDay(arriveAt) - toUtcDay(departAt)) / MS_PER_DAY)

export const formatSchedule = (flight: Flight): string => {
  const offset = dayOffset(flight.departure.at, flight.arrival.at)
  const suffix = offset > 0 ? ` +${offset}` : ''
  return `${formatTime(flight.departure.at)} → ${formatTime(flight.arrival.at)}${suffix}`
}

export const formatDuration = (minutes: number): string => {
  const hours = Math.floor(minutes / MINUTES_PER_HOUR)
  const rest = minutes % MINUTES_PER_HOUR
  if (hours === 0) return `${rest}m`
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`
}

export const formatStops = (flight: Flight): string => {
  if (flight.stops === 0) return 'Directo'
  const noun = flight.stops === 1 ? 'escala' : 'escalas'
  const airports = flight.layovers.map((layover) => layover.airport).join(', ')
  return `${flight.stops} ${noun} · ${airports}`
}

export const airlinesLabel = (flight: Flight): string =>
  [...new Set(flight.legs.map((leg) => leg.airline.name))].join(' + ')

const formatDate = (date: string): { weekday: string; day: number; month: string } => {
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number)
  const weekdayIndex = new Date(Date.UTC(year, month - 1, day)).getUTCDay()
  return { weekday: WEEKDAY_NAMES[weekdayIndex] ?? '', day, month: MONTH_NAMES[month - 1] ?? '' }
}

export const formatDayTitle = (date: string): string => {
  const { weekday, day, month } = formatDate(date)
  return `${weekday} ${day} de ${month}`
}

const FAIREST_DAY_SUFFIX = ', vuelo más justo del mes'

export const dayAriaLabel = (
  date: string,
  price: string | null,
  isCheapest: boolean,
  state: DayState,
  isFairest = false,
): string => {
  const title = formatDayTitle(date)
  if (state === 'none') return `${title}, sin vuelos con estos filtros`
  if (state === 'error') return `${title}, no se pudo consultar`
  if (state === 'past') return `${title}, día pasado`
  const priced = `${title}, ${price}`
  const cheapestMark = isCheapest ? ', el más barato' : ''
  const fairestMark = isFairest ? FAIREST_DAY_SUFFIX : ''
  return `${priced}${cheapestMark}${fairestMark}`
}

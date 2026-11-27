import { WEEKDAY_NAMES } from './flightText'

export interface GridCell {
  date: string
  column: number
  row: number
}

export interface WeekdayHeader {
  name: string
  initial: string
}

const ALLOWED_MONTH_COUNT = 12
const DAYS_PER_WEEK = 7
const FIRST_WEEKDAY_INDEX = 1

const MONTH_NAMES: readonly string[] = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
]

const pad = (value: number): string => String(value).padStart(2, '0')

const toMonth = (year: number, monthIndex: number): string => {
  const absolute = year * 12 + monthIndex
  return `${Math.floor(absolute / 12)}-${pad((absolute % 12) + 1)}`
}

const parseMonth = (month: string): { year: number; monthIndex: number } => {
  const [year = 0, monthNumber = 1] = month.split('-').map(Number)
  return { year, monthIndex: monthNumber - 1 }
}

export const currentMonth = (today: Date): string => toMonth(today.getFullYear(), today.getMonth())

export const shiftMonth = (month: string, delta: number): string => {
  const { year, monthIndex } = parseMonth(month)
  return toMonth(year, monthIndex + delta)
}

export const allowedMonths = (today: Date): string[] => {
  const first = currentMonth(today)
  return Array.from({ length: ALLOWED_MONTH_COUNT }, (_, offset) => shiftMonth(first, offset))
}

export const isAllowedMonth = (month: string, today: Date): boolean => allowedMonths(today).includes(month)

export const adjacentMonth = (month: string, step: 1 | -1, today: Date): string | null => {
  const candidate = shiftMonth(month, step)
  return isAllowedMonth(candidate, today) ? candidate : null
}

export const monthLabel = (month: string): string => {
  const { year, monthIndex } = parseMonth(month)
  return `${MONTH_NAMES[monthIndex]} ${year}`
}

export const monthGrid = (month: string): GridCell[] => {
  const { year, monthIndex } = parseMonth(month)
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate()
  const firstColumn = (new Date(Date.UTC(year, monthIndex, 1)).getUTCDay() + 6) % 7
  return Array.from({ length: daysInMonth }, (_, dayIndex) => {
    const slot = firstColumn + dayIndex
    return { date: `${month}-${pad(dayIndex + 1)}`, column: slot % 7, row: Math.floor(slot / 7) }
  })
}

export const WEEKDAY_HEADERS: readonly WeekdayHeader[] = Array.from({ length: DAYS_PER_WEEK }, (_, column) => {
  const name = WEEKDAY_NAMES[(column + FIRST_WEEKDAY_INDEX) % DAYS_PER_WEEK] ?? ''
  return { name, initial: name.charAt(0) }
})

import { formatPrice } from './currency'
import type { CurrencyCode } from './currency'
import { optionsCount } from './dayPanel'
import { formatDayTitle } from './flightText'
import type { DaySummary } from './monthPrices'

export interface SearchAnnouncementInput {
  isSearching: boolean
  cheapest: DaySummary | null
  currency: CurrencyCode
}

export interface LiveAnnouncementInput extends SearchAnnouncementInput {
  chosenDay: DaySummary | null
}

export const SEARCHING_ANNOUNCEMENT = 'Buscando…'

export const searchAnnouncement = ({ isSearching, cheapest, currency }: SearchAnnouncementInput): string | null => {
  if (isSearching) return SEARCHING_ANNOUNCEMENT
  if (cheapest === null || cheapest.minPrice === null) return null
  return `Listo: el día más barato es ${formatDayTitle(cheapest.date)}, ${formatPrice(cheapest.minPrice, currency)}`
}

export const dayAnnouncement = (summary: DaySummary | null, currency: CurrencyCode): string | null => {
  if (summary === null || summary.state === 'past') return null
  const title = formatDayTitle(summary.date)
  if (summary.state === 'none') return `${title}: no hay vuelos con estos filtros`
  if (summary.state === 'error' || summary.minPrice === null) return `${title}: no se pudo consultar`
  return `${title}: ${optionsCount(summary.flights.length)}, desde ${formatPrice(summary.minPrice, currency)}`
}

export const liveAnnouncement = ({ chosenDay, ...search }: LiveAnnouncementInput): string | null =>
  !search.isSearching && chosenDay !== null ? dayAnnouncement(chosenDay, search.currency) : searchAnnouncement(search)

import type { FxResponse } from '../api/types'
import { formatPrice } from './currency'
import type { FxRates } from './currency'

export const FX_UNAVAILABLE_REASON = 'No pudimos obtener la cotización del dólar'

const FX_TIME_ZONE = 'America/Argentina/Buenos_Aires'

const quoteTimeFormat = new Intl.DateTimeFormat('es-AR', {
  timeZone: FX_TIME_ZONE,
  day: 'numeric',
  month: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  hourCycle: 'h23',
})

const formatQuoteTime = (at: string): string => {
  const parts = new Map(quoteTimeFormat.formatToParts(new Date(at)).map((part) => [part.type, part.value]))
  const part = (type: Intl.DateTimeFormatPartTypes): string => (parts.get(type) ?? '').padStart(2, '0')
  return `${part('day')}/${part('month')} ${part('hour')}:${part('minute')}`
}

export const fxRatesFrom = (quote: FxResponse): FxRates => ({
  tarjeta: quote.tarjeta.rate,
  oficial: quote.oficial.rate,
})

export const fxUpdatedAt = (quote: FxResponse): string =>
  Date.parse(quote.oficial.updatedAt) < Date.parse(quote.tarjeta.updatedAt)
    ? quote.oficial.updatedAt
    : quote.tarjeta.updatedAt

export const formatFxNote = (rates: FxRates, updatedAt: string): string => {
  const tarjeta = formatPrice(rates.tarjeta, 'ARS')
  const oficial = formatPrice(rates.oficial, 'ARS')
  return `Cotización: dólar tarjeta ${tarjeta} · oficial ${oficial} (cabotaje) · ${formatQuoteTime(updatedAt)}`
}

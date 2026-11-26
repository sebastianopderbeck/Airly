import type { RouteScope } from './routeScope'

export interface BagFee {
  byScope: Partial<Record<RouteScope, number>>
  source: string
  checkedAt: string
}

export const BAG_FEES: ReadonlyMap<string, BagFee> = new Map([
  [
    'JA',
    {
      byScope: { domestic: 8.16 },
      source: 'https://jetsmart.com/ar/es/opcionales',
      checkedAt: '2026-11-26',
    },
  ],
  [
    'AA',
    {
      byScope: { intercontinental: 70 },
      source: 'https://news.aa.com/news/news-details/2026/American-Airlines-updates-bag-fees-and-Basic-Economy-fares-OPS-POL-04/default.aspx',
      checkedAt: '2026-11-26',
    },
  ],
  [
    'DL',
    {
      byScope: { intercontinental: 60 },
      source: 'https://www.delta.com/ca/en/flight-deals/latin-america-flights',
      checkedAt: '2026-11-26',
    },
  ],
  [
    'AR',
    {
      byScope: { domestic: 26.06, regional: 40, intercontinental: 100 },
      source: 'https://www.aerolineas.com.ar/franquicia-de-equipaje?tab=exceso-de-equipaje',
      checkedAt: '2026-11-26',
    },
  ],
  [
    'LA',
    {
      byScope: { regional: 35, intercontinental: 35 },
      source: 'https://www.latamairlines.com/ar/es/experiencia/prepara-tu-viaje/equipaje/valores-bodega',
      checkedAt: '2026-11-26',
    },
  ],
  [
    'IB',
    {
      byScope: { intercontinental: 58 },
      source: 'https://www.iberia.com/es/equipajes/franquicia-bodega/',
      checkedAt: '2026-11-26',
    },
  ],
])

export const bagFeeFor = (
  airlineCode: string,
  scope: RouteScope,
  fees: ReadonlyMap<string, BagFee> = BAG_FEES,
): number | null => fees.get(airlineCode)?.byScope[scope] ?? null

const median = (values: number[]): number | null => {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  const upper = sorted[middle] ?? 0
  const lower = sorted[middle - 1] ?? upper
  return sorted.length % 2 === 0 ? (lower + upper) / 2 : upper
}

export const genericFeeFor = (
  scope: RouteScope,
  fees: ReadonlyMap<string, BagFee> = BAG_FEES,
): number | null =>
  median(
    [...fees.values()].flatMap(({ byScope }) => {
      const usd = byScope[scope]
      return usd === undefined ? [] : [usd]
    }),
  )

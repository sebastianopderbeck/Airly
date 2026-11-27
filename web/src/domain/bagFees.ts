import type { RouteScope } from './routeScope'

export interface ScopeFee {
  usd: number
  isMinimum: boolean
}

export interface BagFee {
  byScope: Partial<Record<RouteScope, ScopeFee>>
  perLeg?: boolean
  source: string
  checkedAt: string
}

export const BAG_FEES: ReadonlyMap<string, BagFee> = new Map([
  [
    'JA',
    {
      byScope: { domestic: { usd: 7.75, isMinimum: true } },
      source: 'https://jetsmart.com/ar/es/opcionales',
      checkedAt: '2026-11-26',
    },
  ],
  [
    'AA',
    {
      byScope: { intercontinental: { usd: 70, isMinimum: false } },
      source: 'https://news.aa.com/news/news-details/2026/American-Airlines-updates-bag-fees-and-Basic-Economy-fares-OPS-POL-04/default.aspx',
      checkedAt: '2026-11-26',
    },
  ],
  [
    'DL',
    {
      byScope: { intercontinental: { usd: 60, isMinimum: false } },
      source: 'https://www.delta.com/ca/en/flight-deals/latin-america-flights',
      checkedAt: '2026-11-26',
    },
  ],
  [
    'AR',
    {
      byScope: {
        domestic: { usd: 26.06, isMinimum: true },
        regional: { usd: 40, isMinimum: false },
        intercontinental: { usd: 100, isMinimum: false },
      },
      perLeg: true,
      source: 'https://www.aerolineas.com.ar/franquicia-de-equipaje?tab=exceso-de-equipaje',
      checkedAt: '2026-11-26',
    },
  ],
  [
    'LA',
    {
      byScope: { regional: { usd: 35, isMinimum: true }, intercontinental: { usd: 35, isMinimum: true } },
      source: 'https://www.latamairlines.com/ar/es/experiencia/prepara-tu-viaje/equipaje/valores-bodega',
      checkedAt: '2026-11-26',
    },
  ],
  [
    'IB',
    {
      byScope: { intercontinental: { usd: 58, isMinimum: true } },
      source: 'https://www.iberia.com/es/equipajes/franquicia-bodega/',
      checkedAt: '2026-11-26',
    },
  ],
])

export const bagFeeFor = (
  airlineCode: string,
  scope: RouteScope,
  fees: ReadonlyMap<string, BagFee> = BAG_FEES,
): ScopeFee | null => fees.get(airlineCode)?.byScope[scope] ?? null

export const chargesPerLeg = (airlineCode: string, fees: ReadonlyMap<string, BagFee> = BAG_FEES): boolean =>
  fees.get(airlineCode)?.perLeg ?? false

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
      const fee = byScope[scope]
      return fee === undefined ? [] : [fee.usd]
    }),
  )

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
])

export const bagFeeFor = (
  airlineCode: string,
  scope: RouteScope,
  fees: ReadonlyMap<string, BagFee> = BAG_FEES,
): number | null => fees.get(airlineCode)?.byScope[scope] ?? null

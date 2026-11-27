import type { RouteScope } from './routeScope'

export type BaggageStatus = 'included' | 'notIncluded' | 'unknown'

export interface BaggagePolicy {
  byScope: Partial<Record<RouteScope, Exclude<BaggageStatus, 'unknown'>>>
  source: string
  checkedAt: string
}

export const BAGGAGE_POLICIES: ReadonlyMap<string, BaggagePolicy> = new Map([
  [
    'FO',
    {
      byScope: { domestic: 'notIncluded', regional: 'notIncluded' },
      source: 'https://ayuda.flybondi.com/es-419/article/112-cuanto-tengo-que-pagar-por-mi-equipaje',
      checkedAt: '2026-11-26',
    },
  ],
  [
    'JA',
    {
      byScope: { domestic: 'notIncluded', regional: 'notIncluded' },
      source: 'https://jetsmart.com/ar/es/vuela-smart/home',
      checkedAt: '2026-11-26',
    },
  ],
  [
    'AA',
    {
      byScope: { intercontinental: 'notIncluded' },
      source: 'https://www.aa.com/web/i18n/customer-service/support/optional-service-fees.html',
      checkedAt: '2026-11-26',
    },
  ],
  [
    'DL',
    {
      byScope: { intercontinental: 'notIncluded' },
      source: 'https://www.delta.com/gb/en/flight-deals/flight-deals-by-region/flights-to-latin-america',
      checkedAt: '2026-11-26',
    },
  ],
  [
    'IB',
    {
      byScope: { intercontinental: 'notIncluded' },
      source: 'https://www.iberia.com/us/fare-classes/economy/',
      checkedAt: '2026-11-26',
    },
  ],
  [
    'KL',
    {
      byScope: { intercontinental: 'notIncluded' },
      source: 'https://www.klm.com.ar/en/information/baggage/checked-baggage-allowance',
      checkedAt: '2026-11-26',
    },
  ],
  [
    'LH',
    {
      byScope: { intercontinental: 'notIncluded' },
      source: 'https://www.lufthansa.com/at/en/freigepaeck-regeln',
      checkedAt: '2026-11-26',
    },
  ],
])

export const policyStatus = (
  airlineCode: string,
  scope: RouteScope,
  policies: ReadonlyMap<string, BaggagePolicy> = BAGGAGE_POLICIES,
): BaggageStatus => policies.get(airlineCode)?.byScope[scope] ?? 'unknown'

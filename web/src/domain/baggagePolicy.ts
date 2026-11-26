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
      source: 'https://blog.flybondi.com/post/guia-completa-sobre-equipaje-en-flybondi',
      checkedAt: '2026-11-26',
    },
  ],
  [
    'JA',
    {
      byScope: { domestic: 'notIncluded', regional: 'notIncluded' },
      source: 'https://jetsmart.com/ar/es/vuela-smart',
      checkedAt: '2026-11-26',
    },
  ],
])

export const policyStatus = (
  airlineCode: string,
  scope: RouteScope,
  policies: ReadonlyMap<string, BaggagePolicy> = BAGGAGE_POLICIES,
): BaggageStatus => policies.get(airlineCode)?.byScope[scope] ?? 'unknown'

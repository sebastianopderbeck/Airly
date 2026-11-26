export interface Airline {
  code: string
  name: string
}

export interface Endpoint {
  airport: string
  country: string
  at: string
}

export interface Leg {
  airline: Airline
  flightNumber: string
  from: string
  to: string
  departAt: string
  arriveAt: string
}

export interface Layover {
  airport: string
  durationMinutes: number
}

export interface Flight {
  id: string
  price: number
  durationMinutes: number
  stops: number
  selfTransfer: boolean
  departure: Endpoint
  arrival: Endpoint
  legs: Leg[]
  layovers: Layover[]
  bookingUrl: string
}

export type DayStatus = 'ok' | 'empty' | 'error' | 'past'

export interface DayResult {
  date: string
  status: DayStatus
  fetchedAt: string | null
  flights: Flight[]
  error?: string | null
}

export type PlaceType = 'city' | 'airport'

export interface Place {
  type: PlaceType
  code: string
  name: string
  airports: string[]
  country: string
}

export interface MonthResponse {
  origin: Place
  destination: Place
  month: string
  currency: 'USD'
  stale: boolean
  days: DayResult[]
}

export interface FxRate {
  rate: number
  updatedAt: string
}

export interface FxResponse {
  tarjeta: FxRate
  oficial: FxRate
}

export type ApiErrorCode =
  | 'UNKNOWN_PLACE'
  | 'INVALID_MONTH'
  | 'PROVIDER_BLOCKED'
  | 'FX_UNAVAILABLE'
  | 'NETWORK'
  | 'UNKNOWN'

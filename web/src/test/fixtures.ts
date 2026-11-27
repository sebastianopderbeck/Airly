import type { DayResult, Flight, FxResponse, MonthResponse } from '../api/types'

export const makeFlight = (overrides: Partial<Flight> = {}): Flight => ({
  id: 'LA8064-LA704-2027-03-06',
  price: 520,
  durationMinutes: 1160,
  stops: 1,
  selfTransfer: false,
  departure: { airport: 'EZE', country: 'AR', at: '2027-03-06T06:10:00' },
  arrival: { airport: 'MAD', country: 'ES', at: '2027-03-07T06:30:00' },
  legs: [
    {
      airline: { code: 'LA', name: 'LATAM' },
      flightNumber: '8064',
      from: 'EZE',
      to: 'GRU',
      departAt: '2027-03-06T06:10:00',
      arriveAt: '2027-03-06T08:55:00',
    },
    {
      airline: { code: 'LA', name: 'LATAM' },
      flightNumber: '704',
      from: 'GRU',
      to: 'MAD',
      departAt: '2027-03-06T11:10:00',
      arriveAt: '2027-03-07T06:30:00',
    },
  ],
  layovers: [{ airport: 'GRU', durationMinutes: 135 }],
  bookingUrl: 'https://www.google.com/travel/flights?q=EZE-MAD-2027-03-06',
  ...overrides,
})

export const makeDay = (overrides: Partial<DayResult> = {}): DayResult => ({
  date: '2027-03-06',
  status: 'ok',
  fetchedAt: '2026-11-26T15:10:00Z',
  flights: [makeFlight()],
  ...overrides,
})

export const makeMonth = (overrides: Partial<MonthResponse> = {}): MonthResponse => ({
  origin: { type: 'city', code: 'BUE', name: 'Buenos Aires', airports: ['EZE', 'AEP'], country: 'AR' },
  destination: { type: 'airport', code: 'MAD', name: 'Madrid Barajas', airports: ['MAD'], country: 'ES' },
  month: '2027-03',
  currency: 'USD',
  stale: false,
  days: [makeDay()],
  ...overrides,
})

export const makeFx = (overrides: Partial<FxResponse> = {}): FxResponse => ({
  tarjeta: { rate: 1550, updatedAt: '2026-11-26T15:00:00Z' },
  oficial: { rate: 1190, updatedAt: '2026-11-26T15:00:00Z' },
  ...overrides,
})

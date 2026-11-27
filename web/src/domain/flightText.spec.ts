import { makeFlight } from '../test/fixtures'
import {
  airlinesLabel,
  dayAriaLabel,
  dayOffset,
  formatDayTitle,
  formatDuration,
  formatSchedule,
  formatStops,
  formatTime,
} from './flightText'

const latamFlight = makeFlight()
const sameDayFlight = makeFlight({
  departure: { airport: 'EZE', country: 'AR', at: '2027-03-06T09:00:00' },
  arrival: { airport: 'AEP', country: 'AR', at: '2027-03-06T11:15:00' },
})
const directFlight = makeFlight({ stops: 0, layovers: [] })
const mixedFlight = makeFlight({
  legs: [
    { ...latamFlight.legs[0]!, airline: { code: 'AR', name: 'Aerolíneas Argentinas' } },
    { ...latamFlight.legs[1]!, airline: { code: 'IB', name: 'Iberia' } },
    { ...latamFlight.legs[1]!, airline: { code: 'IB', name: 'Iberia' } },
  ],
})

describe('flightText', () => {
  it('formats the time of day', () => {
    expect(formatTime('2027-03-06T06:10:00')).toBe('06:10')
  })

  it('formats schedules with day offset', () => {
    expect(formatSchedule(latamFlight)).toBe('06:10 → 06:30 +1')
    expect(formatSchedule(sameDayFlight)).toBe('09:00 → 11:15')
  })

  it('computes the day offset ignoring time zones', () => {
    expect(dayOffset('2027-03-06T23:55:00', '2027-03-08T01:00:00')).toBe(2)
    expect(dayOffset('2027-03-06T09:00:00', '2027-03-06T11:15:00')).toBe(0)
  })

  it('formats durations', () => {
    expect([1160, 735, 720, 45].map(formatDuration)).toEqual(['19h 20m', '12h 15m', '12h', '45m'])
  })

  it('formats stops', () => {
    expect(formatStops(directFlight)).toBe('Directo')
    expect(formatStops(latamFlight)).toBe('1 escala · GRU')
    expect(
      formatStops(
        makeFlight({
          stops: 2,
          layovers: [
            { airport: 'GRU', durationMinutes: 60 },
            { airport: 'LIS', durationMinutes: 80 },
          ],
        }),
      ),
    ).toBe('2 escalas · GRU, LIS')
  })

  it('joins distinct airline names', () => {
    expect(airlinesLabel(latamFlight)).toBe('LATAM')
    expect(airlinesLabel(mixedFlight)).toBe('Aerolíneas Argentinas + Iberia')
  })

  it('formats day titles in Spanish', () => {
    expect(formatDayTitle('2027-03-06')).toBe('Sábado 6 de marzo')
  })

  it('builds day aria labels by state', () => {
    expect(dayAriaLabel('2027-03-06', 'US$ 520', true, 'ok')).toBe('Sábado 6 de marzo, US$ 520, el más barato')
    expect(dayAriaLabel('2027-03-06', 'US$ 520', false, 'ok')).toBe('Sábado 6 de marzo, US$ 520')
    expect(dayAriaLabel('2027-03-06', 'US$ 520', false, 'ok', true)).toBe(
      'Sábado 6 de marzo, US$ 520, vuelo más justo del mes',
    )
    expect(dayAriaLabel('2027-03-06', 'US$ 520', true, 'ok', true)).toBe(
      'Sábado 6 de marzo, US$ 520, el más barato, vuelo más justo del mes',
    )
    expect(dayAriaLabel('2027-03-07', null, false, 'none')).toBe('Domingo 7 de marzo, sin vuelos con estos filtros')
    expect(dayAriaLabel('2027-03-08', null, false, 'error')).toBe('Lunes 8 de marzo, no se pudo consultar')
    expect(dayAriaLabel('2027-03-09', null, false, 'past')).toBe('Martes 9 de marzo, día pasado')
  })
})

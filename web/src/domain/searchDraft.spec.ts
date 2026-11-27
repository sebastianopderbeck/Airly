import type { Place } from '../api/types'
import { draftSearch, placeDraft, resolveDraft, searchKey, withPick } from './searchDraft'
import type { CommittedSearch, SearchDraft } from './searchDraft'

const buenosAires: Place = { type: 'city', code: 'BUE', name: 'Buenos Aires', airports: ['EZE', 'AEP'], country: 'AR' }
const madrid: Place = { type: 'city', code: 'MAD', name: 'Madrid', airports: ['MAD'], country: 'ES' }
const lisbon: Place = { type: 'city', code: 'LIS', name: 'Lisboa', airports: ['LIS'], country: 'PT' }

const committed = (overrides: Partial<CommittedSearch> = {}): CommittedSearch => ({
  from: 'BUE',
  to: 'MAD',
  month: '2027-03',
  fromPlace: null,
  toPlace: null,
  ...overrides,
})

const draftOf = (overrides: Partial<SearchDraft> = {}): SearchDraft => ({
  origin: { place: null, code: 'BUE' },
  destination: { place: null, code: 'MAD' },
  month: '2027-03',
  ...overrides,
})

describe('searchKey', () => {
  it('names the committed route and month', () => {
    expect(searchKey(committed())).toBe('BUE-MAD-2027-03')
    expect(searchKey(committed({ to: null }))).toBe('BUE--2027-03')
  })
})

describe('placeDraft', () => {
  it('keeps the picked place with its code', () => {
    expect(placeDraft(lisbon)).toEqual({ place: lisbon, code: 'LIS' })
  })
})

describe('resolveDraft', () => {
  it('starts from the committed search and its resolved places', () => {
    expect(resolveDraft({ searchKey: 'BUE-MAD-2027-03' }, committed({ fromPlace: buenosAires, toPlace: madrid }))).toEqual({
      origin: { place: buenosAires, code: 'BUE' },
      destination: { place: madrid, code: 'MAD' },
      month: '2027-03',
    })
  })

  it('has no destination before one is chosen', () => {
    expect(resolveDraft({ searchKey: 'BUE--2027-03' }, committed({ to: null })).destination).toBeNull()
  })

  it('prefers what the user picked for the same search', () => {
    const picks = { searchKey: 'BUE-MAD-2027-03', origin: placeDraft(lisbon), month: '2026-12' }
    expect(resolveDraft(picks, committed({ fromPlace: buenosAires }))).toEqual({
      origin: { place: lisbon, code: 'LIS' },
      destination: { place: null, code: 'MAD' },
      month: '2026-12',
    })
  })

  it('ignores picks made for another search', () => {
    const picks = { searchKey: 'BUE-MAD-2027-03', month: '2026-12' }
    expect(resolveDraft(picks, committed({ to: 'LIS' })).month).toBe('2027-03')
  })
})

describe('withPick', () => {
  it('adds a pick to the picks of the same search', () => {
    expect(withPick({ searchKey: 'K', month: '2026-12' }, 'K', { origin: placeDraft(lisbon) })).toEqual({
      searchKey: 'K',
      month: '2026-12',
      origin: { place: lisbon, code: 'LIS' },
    })
  })

  it('drops the picks of another search', () => {
    expect(withPick({ searchKey: 'OLD', month: '2026-12' }, 'NEW', { origin: placeDraft(lisbon) })).toEqual({
      searchKey: 'NEW',
      origin: { place: lisbon, code: 'LIS' },
    })
  })
})

describe('draftSearch', () => {
  it('searches the draft route and month', () => {
    expect(draftSearch(draftOf())).toEqual({ from: 'BUE', to: 'MAD', month: '2027-03' })
  })

  it('searches another destination with the draft origin and month', () => {
    expect(draftSearch(draftOf({ origin: placeDraft(lisbon), month: '2026-12' }), 'MIA')).toEqual({
      from: 'LIS',
      to: 'MIA',
      month: '2026-12',
    })
  })

  it('is null without a destination', () => {
    expect(draftSearch(draftOf({ destination: null }))).toBeNull()
  })

  it('is null when the destination equals the origin', () => {
    expect(draftSearch(draftOf({ destination: { place: null, code: 'BUE' } }))).toBeNull()
    expect(draftSearch(draftOf(), 'BUE')).toBeNull()
  })
})

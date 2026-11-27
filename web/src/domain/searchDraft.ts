import type { Place } from '../api/types'

export interface DraftPlace {
  place: Place | null
  code: string
}

export interface SearchDraft {
  origin: DraftPlace
  destination: DraftPlace | null
  month: string
}

export interface DraftPatch {
  origin?: DraftPlace
  destination?: DraftPlace
  month?: string
}

export interface DraftPicks extends DraftPatch {
  searchKey: string
}

export interface CommittedSearch {
  from: string
  to: string | null
  month: string
  fromPlace: Place | null
  toPlace: Place | null
}

export interface SearchRequest {
  from: string
  to: string
  month: string
}

export const searchKey = ({ from, to, month }: Pick<CommittedSearch, 'from' | 'to' | 'month'>): string =>
  `${from}-${to ?? ''}-${month}`

export const placeDraft = (place: Place): DraftPlace => ({ place, code: place.code })

const committedDestination = ({ to, toPlace }: CommittedSearch): DraftPlace | null =>
  to === null ? null : { place: toPlace, code: to }

export const resolveDraft = (picks: DraftPicks, committed: CommittedSearch): SearchDraft => {
  const current: DraftPatch = picks.searchKey === searchKey(committed) ? picks : {}
  return {
    origin: current.origin ?? { place: committed.fromPlace, code: committed.from },
    destination: current.destination ?? committedDestination(committed),
    month: current.month ?? committed.month,
  }
}

export const withPick = (picks: DraftPicks, key: string, patch: DraftPatch): DraftPicks => ({
  ...(picks.searchKey === key ? picks : {}),
  ...patch,
  searchKey: key,
})

export const draftSearch = (
  draft: SearchDraft,
  to: string | null = draft.destination?.code ?? null,
): SearchRequest | null =>
  to === null || to === draft.origin.code ? null : { from: draft.origin.code, to, month: draft.month }

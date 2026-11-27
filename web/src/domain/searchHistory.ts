import type { SearchState } from './searchState'

export type HistoryMode = 'push' | 'replace'

const PUSHED_FIELDS: ReadonlyArray<keyof SearchState> = ['from', 'to', 'month']

export const historyModeFor = (patch: Partial<SearchState>): HistoryMode =>
  PUSHED_FIELDS.some((field) => field in patch) ? 'push' : 'replace'

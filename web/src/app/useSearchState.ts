import { useCallback, useEffect, useMemo, useState } from 'react'
import { historyModeFor } from '../domain/searchHistory'
import type { HistoryMode } from '../domain/searchHistory'
import { parseSearchState, serializeSearchState } from '../domain/searchState'
import type { SearchState } from '../domain/searchState'

interface UpdateOptions {
  history?: HistoryMode
}

type UpdateSearchState = (patch: Partial<SearchState>, options?: UpdateOptions) => void

const useSearchState = (today: Date): [SearchState, UpdateSearchState] => {
  const [query, setQuery] = useState(() => window.location.search)
  const state = useMemo(() => parseSearchState(query, today), [query, today])

  useEffect(() => {
    const syncFromLocation = (): void => setQuery(window.location.search)
    window.addEventListener('popstate', syncFromLocation)
    return () => window.removeEventListener('popstate', syncFromLocation)
  }, [])

  const update = useCallback<UpdateSearchState>(
    (patch, options = {}) => {
      const next = { ...state, ...patch }
      const search = `?${serializeSearchState(next)}`
      const mode = options.history ?? historyModeFor(patch)
      if (mode === 'push') {
        window.history.pushState(null, '', search)
      } else {
        window.history.replaceState(null, '', search)
      }
      setQuery(search)
    },
    [state],
  )

  return [state, update]
}

export default useSearchState

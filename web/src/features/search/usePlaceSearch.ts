import { useQuery } from '@tanstack/react-query'
import { fetchPlaces } from '../../api/client'
import type { Place } from '../../api/types'
import useDebouncedValue from '../../hooks/useDebouncedValue'

interface UsePlaceSearchResult {
  places: Place[]
  isLoading: boolean
}

const MIN_QUERY_LENGTH = 2
const DEBOUNCE_MS = 200
const NO_PLACES: Place[] = []

const usePlaceSearch = (query: string): UsePlaceSearchResult => {
  const debounced = useDebouncedValue(query.trim(), DEBOUNCE_MS)
  const enabled = debounced.length >= MIN_QUERY_LENGTH
  const { data, isFetching } = useQuery({
    queryKey: ['places', debounced],
    queryFn: ({ signal }) => fetchPlaces(debounced, signal),
    enabled,
  })

  return { places: enabled ? (data ?? NO_PLACES) : NO_PLACES, isLoading: enabled && isFetching }
}

export default usePlaceSearch

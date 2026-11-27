import { useCallback, useMemo, useState } from 'react'
import { resolveDraft, searchKey, withPick } from '../../domain/searchDraft'
import type { CommittedSearch, DraftPatch, DraftPicks, SearchDraft } from '../../domain/searchDraft'

export interface SearchDraftControls {
  draft: SearchDraft
  changeDraft: (patch: DraftPatch) => void
}

const useSearchDraft = ({ from, to, month, fromPlace, toPlace }: CommittedSearch): SearchDraftControls => {
  const key = searchKey({ from, to, month })
  const [picks, setPicks] = useState<DraftPicks>({ searchKey: key })

  if (picks.searchKey !== key) {
    setPicks({ searchKey: key })
  }

  const draft = useMemo(
    () => resolveDraft(picks, { from, to, month, fromPlace, toPlace }),
    [picks, from, to, month, fromPlace, toPlace],
  )
  const changeDraft = useCallback((patch: DraftPatch) => setPicks((current) => withPick(current, key, patch)), [key])

  return { draft, changeDraft }
}

export default useSearchDraft

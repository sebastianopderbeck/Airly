import { useCallback, useState } from 'react'
import SearchBar from '../features/search/SearchBar'
import useSearchDraft from '../features/search/useSearchDraft'
import MonthView from '../features/month-view/MonthView'
import useFx from '../features/month-view/useFx'
import useMonthFlights from '../features/month-view/useMonthFlights'
import { SegmentedControl, ThemeToggle } from '../design-system'
import type { SegmentedOption } from '../design-system'
import { selectableCurrency } from '../domain/currency'
import type { CurrencyCode } from '../domain/currency'
import { FX_UNAVAILABLE_REASON } from '../domain/fxQuote'
import { draftSearch, searchKey } from '../domain/searchDraft'
import type { SearchRequest } from '../domain/searchDraft'
import { searchableDestination } from '../domain/searchState'
import type { ViewMode } from '../domain/searchState'
import AppProviders from './providers'
import useSearchState from './useSearchState'
import { useTheme } from './useTheme'
import styles from './App.module.css'

interface AppProps {
  today?: Date
}

interface AppContentProps {
  today: Date
}

const VIEW_OPTIONS: ReadonlyArray<SegmentedOption<ViewMode>> = [
  { value: 'calendar', label: 'Calendario' },
  { value: 'chart', label: 'Gráfico' },
]

const CURRENCY_OPTIONS: ReadonlyArray<SegmentedOption<CurrencyCode>> = [
  { value: 'USD', label: 'US$' },
  { value: 'ARS', label: '$' },
]

const CURRENCY_OPTIONS_WITHOUT_FX: ReadonlyArray<SegmentedOption<CurrencyCode>> = [
  { value: 'USD', label: 'US$' },
  { value: 'ARS', label: '$', disabled: true, title: FX_UNAVAILABLE_REASON },
]

const AppContent = ({ today }: AppContentProps): React.JSX.Element => {
  const [state, updateState] = useSearchState(today)
  const { theme, toggleTheme } = useTheme()
  const fx = useFx(searchableDestination(state.from, state.to) !== null)
  const { query } = useMonthFlights({ from: state.from, to: state.to, month: state.month })
  const { draft, changeDraft } = useSearchDraft({
    from: state.from,
    to: state.to,
    month: state.month,
    fromPlace: query.data?.origin ?? null,
    toPlace: query.data?.destination ?? null,
  })

  const submitSearch = useCallback(
    (request: SearchRequest) => updateState({ ...request, day: null }),
    [updateState],
  )
  const pickDestination = useCallback(
    (to: string) => {
      const request = draftSearch(draft, to)
      if (request !== null) submitSearch(request)
    },
    [draft, submitSearch],
  )

  const currencyOptions = fx.isUnavailable ? CURRENCY_OPTIONS_WITHOUT_FX : CURRENCY_OPTIONS

  return (
    <div className={styles['app']}>
      <header className={styles['top']}>
        <h1 className={styles['logo']}>
          Airly<span className={styles['dot']}>.</span>
        </h1>
        <SegmentedControl
          ariaLabel="Vista"
          options={VIEW_OPTIONS}
          value={state.view}
          onChange={(view) => updateState({ view })}
        />
        <SegmentedControl
          ariaLabel="Moneda"
          size="sm"
          options={currencyOptions}
          value={selectableCurrency(state.currency, fx.isUnavailable)}
          onChange={(currency) => updateState({ currency })}
        />
        <ThemeToggle theme={theme} onToggle={toggleTheme} />
      </header>
      <SearchBar
        key={searchKey(state)}
        draft={draft}
        today={today}
        isSearching={query.isLoading}
        onDraftChange={changeDraft}
        onSubmit={submitSearch}
      />
      <section aria-label="Vista mensual" className={styles['month']}>
        <MonthView
          state={state}
          searchOrigin={draft.origin.code}
          onStateChange={updateState}
          onPickDestination={pickDestination}
          rates={fx.rates}
          fxUpdatedAt={fx.updatedAt}
          today={today}
        />
      </section>
    </div>
  )
}

const App = ({ today }: AppProps): React.JSX.Element => {
  const [now] = useState(() => today ?? new Date())

  return (
    <AppProviders>
      <AppContent today={now} />
    </AppProviders>
  )
}

export default App

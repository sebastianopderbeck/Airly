import { useState } from 'react'
import SearchBar from '../features/search/SearchBar'
import MonthView from '../features/month-view/MonthView'
import useFx from '../features/month-view/useFx'
import useMonthFlights from '../features/month-view/useMonthFlights'
import { SegmentedControl, ThemeToggle } from '../design-system'
import type { SegmentedOption } from '../design-system'
import { selectableCurrency } from '../domain/currency'
import type { CurrencyCode } from '../domain/currency'
import { FX_UNAVAILABLE_REASON } from '../domain/fxQuote'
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
        key={`${state.from}-${state.to}-${state.month}`}
        from={query.data?.origin ?? null}
        to={query.data?.destination ?? null}
        fromCode={state.from}
        toCode={state.to}
        month={state.month}
        today={today}
        isSearching={query.isLoading}
        onSubmit={({ from, to, month }) => updateState({ from, to, month, day: null })}
      />
      <section aria-label="Vista mensual" className={styles['month']}>
        <MonthView
          state={state}
          onStateChange={updateState}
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

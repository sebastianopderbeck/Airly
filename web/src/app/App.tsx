import { useState } from 'react'
import SearchBar from '../features/search/SearchBar'
import { EmptyState, SegmentedControl, ThemeToggle } from '../design-system'
import type { SegmentedOption } from '../design-system'
import type { CurrencyCode } from '../domain/currency'
import type { ViewMode } from '../domain/searchState'
import AppProviders from './providers'
import useSearchState from './useSearchState'
import { useTheme } from './useTheme'
import styles from './App.module.css'

interface AppProps {
  today?: Date
}

const VIEW_OPTIONS: ReadonlyArray<SegmentedOption<ViewMode>> = [
  { value: 'calendar', label: 'Calendario' },
  { value: 'chart', label: 'Gráfico' },
]

const CURRENCY_OPTIONS: ReadonlyArray<SegmentedOption<CurrencyCode>> = [
  { value: 'USD', label: 'US$' },
  { value: 'ARS', label: '$' },
]

const AppContent = ({ today }: { today: Date }): React.JSX.Element => {
  const [state, updateState] = useSearchState(today)
  const { theme, toggleTheme } = useTheme()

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
          options={CURRENCY_OPTIONS}
          value={state.currency}
          onChange={(currency) => updateState({ currency })}
        />
        <ThemeToggle theme={theme} onToggle={toggleTheme} />
      </header>
      <SearchBar
        key={`${state.from}-${state.to}-${state.month}`}
        from={null}
        to={null}
        fromCode={state.from}
        toCode={state.to}
        month={state.month}
        today={today}
        isSearching={false}
        onSubmit={({ from, to, month }) => updateState({ from, to, month })}
      />
      <section aria-label="Vista mensual" className={styles['month']}>
        {state.to === null ? <EmptyState title="Elegí un destino para ver el mes" /> : null}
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

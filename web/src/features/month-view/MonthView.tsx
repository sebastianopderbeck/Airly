import { useCallback, useState } from 'react'
import { errorCodeOf } from '../../api/client'
import { Button, Card, EmptyState } from '../../design-system'
import { liveAnnouncement } from '../../domain/announcement'
import { displayCurrency } from '../../domain/currency'
import type { FxRates } from '../../domain/currency'
import type { FlightFilters } from '../../domain/flightFilters'
import { isMonthOver, selectedDate, summaryOn } from '../../domain/monthOverview'
import { oldestFetchedAt } from '../../domain/monthPrices'
import { monthNotice, monthStatus } from '../../domain/monthStatus'
import { searchableDestination } from '../../domain/searchState'
import type { SearchState } from '../../domain/searchState'
import Welcome from '../welcome/Welcome'
import DayPanel from './DayPanel'
import FiltersBar from './FiltersBar'
import FreshnessNote from './FreshnessNote'
import FxNote from './FxNote'
import MonthNavigator from './MonthNavigator'
import PriceStage from './PriceStage'
import useMonthFlights from './useMonthFlights'
import useMonthSummary from './useMonthSummary'
import styles from './MonthView.module.css'

export interface MonthViewProps {
  state: SearchState
  searchOrigin: string
  onStateChange: (patch: Partial<SearchState>) => void
  onPickDestination: (code: string) => void
  rates: FxRates | null
  fxUpdatedAt: string | null
  today: Date
}

const MonthView = ({
  state,
  searchOrigin,
  onStateChange,
  onPickDestination,
  rates,
  fxUpdatedAt,
  today,
}: MonthViewProps): React.JSX.Element => {
  const { query, refresh, isRefreshing, refreshError } = useMonthFlights({
    from: state.from,
    to: state.to,
    month: state.month,
  })
  const currency = displayCurrency(state.currency, rates)
  const { summaries, thresholds, cheapest, fairestDate, range } = useMonthSummary({
    data: query.data,
    filters: state.filters,
    currency,
    rates,
  })
  const [direction, setDirection] = useState<1 | -1>(1)

  const handleSelect = useCallback((day: string) => onStateChange({ day }), [onStateChange])
  const handleFilters = useCallback((filters: FlightFilters) => onStateChange({ filters }), [onStateChange])
  const handleMonth = useCallback(
    (month: string, nextDirection: 1 | -1) => {
      setDirection(nextDirection)
      onStateChange({ month, day: null })
    },
    [onStateChange],
  )

  const status = monthStatus({
    hasRoute: searchableDestination(state.from, state.to) !== null,
    hasData: query.data !== undefined,
    isFetching: query.isFetching,
    errorCode: query.isError ? errorCodeOf(query.error) : null,
  })
  const notice = monthNotice(status)
  const announcement = liveAnnouncement({
    isSearching: status === 'loading',
    cheapest,
    chosenDay: summaryOn(summaries, state.day),
    currency,
  })
  const announcer = (
    <p role="status" aria-live="polite" className={styles['announcer']}>
      {announcement}
    </p>
  )

  if (status === 'noRoute') {
    return <Welcome origin={searchOrigin} onPick={onPickDestination} />
  }

  if (notice !== null) {
    const retry = notice.canRetry ? <Button onClick={() => void query.refetch()}>Reintentar</Button> : undefined
    return (
      <>
        {announcer}
        <EmptyState icon={notice.icon} title={notice.title} description={notice.description} action={retry} />
      </>
    )
  }

  const dayDate = selectedDate(state.day, cheapest)
  const fetchedAt = query.data === undefined ? null : oldestFetchedAt(query.data.days)
  const fxNote =
    currency === 'ARS' && rates !== null && fxUpdatedAt !== null ? (
      <FxNote tarjeta={rates.tarjeta} oficial={rates.oficial} updatedAt={fxUpdatedAt} />
    ) : null
  const side = isMonthOver(summaries) ? (
    <Card>
      <EmptyState icon="📅" title="No quedan días para consultar en este mes. Probá con el siguiente." />
    </Card>
  ) : (
    <DayPanel
      summary={summaryOn(summaries, dayDate)}
      withBag={state.filters.withBag}
      currency={currency}
      rates={rates}
    />
  )

  return (
    <>
      {announcer}
      <div className={styles['view']}>
        <FiltersBar filters={state.filters} onChange={handleFilters} />
        <div className={styles['body']}>
          <Card className={styles['stage']}>
            <MonthNavigator month={state.month} today={today} onChange={handleMonth} />
            <PriceStage
              month={state.month}
              summaries={summaries}
              thresholds={thresholds}
              range={range}
              cheapestDate={cheapest?.date ?? null}
              fairestDate={fairestDate}
              selectedDate={dayDate}
              view={state.view}
              currency={currency}
              routeCodes={{ from: state.from, to: state.to ?? '' }}
              isLoading={status === 'loading'}
              direction={direction}
              dataVersion={query.dataUpdatedAt}
              onSelect={handleSelect}
            />
            <FreshnessNote
              fetchedAt={fetchedAt}
              stale={query.data?.stale ?? false}
              refreshError={refreshError}
              isRefreshing={isRefreshing}
              onRefresh={refresh}
            />
            {fxNote}
          </Card>
          {side}
        </div>
      </div>
    </>
  )
}

export default MonthView

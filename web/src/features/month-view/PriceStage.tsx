import { useCallback, useMemo } from 'react'
import type { CSSProperties } from 'react'
import clsx from 'clsx'
import { AnimatePresence, motion } from 'motion/react'
import type { Transition, Variants } from 'motion/react'
import { PlaneLoader } from '../../design-system'
import { formatPrice } from '../../domain/currency'
import type { CurrencyCode } from '../../domain/currency'
import { dayAriaLabel, formatDayTitle } from '../../domain/flightText'
import type { DaySummary } from '../../domain/monthPrices'
import { monthGrid, monthLabel } from '../../domain/monthRange'
import type { GridCell } from '../../domain/monthRange'
import { barHeightPercent, priceLevel } from '../../domain/priceLevel'
import type { LevelThresholds, PriceLevel } from '../../domain/priceLevel'
import type { ViewMode } from '../../domain/searchState'
import DayPrice from './DayPrice'
import type { DayView } from './DayPrice'
import { useCalendarKeyboard } from './useCalendarKeyboard'
import styles from './PriceStage.module.css'

interface PriceRange {
  min: number
  max: number
}

export interface PriceStageProps {
  month: string
  summaries: DaySummary[]
  thresholds: LevelThresholds | null
  range: PriceRange | null
  cheapestDate: string | null
  selectedDate: string | null
  view: ViewMode
  currency: CurrencyCode
  isLoading: boolean
  direction: 1 | -1
  dataVersion: number
  onSelect: (date: string) => void
}

interface DayViewContext {
  summaryByDate: ReadonlyMap<string, DaySummary>
  thresholds: LevelThresholds | null
  range: PriceRange | null
  cheapestDate: string | null
  view: ViewMode
  currency: CurrencyCode
  isLoading: boolean
}

const MORPH_STAGGER_SECONDS = 0.012
const ENTRY_STAGGER_SECONDS = 0.045
const SWIPE_OFFSET_PX = 36
const LOADING_BAR_PERCENT = 100
const AXIS_STEP = 5
const STANDARD_EASE: [number, number, number, number] = [0.2, 0.8, 0.2, 1]
const SWIPE_TRANSITION: Transition = { duration: 0.35, ease: STANDARD_EASE }
const LOADER_TRANSITION: Transition = { duration: 0.25, ease: STANDARD_EASE }

const WEEKDAY_HEADERS: ReadonlyArray<{ id: string; initial: string }> = [
  { id: 'monday', initial: 'L' },
  { id: 'tuesday', initial: 'M' },
  { id: 'wednesday', initial: 'M' },
  { id: 'thursday', initial: 'J' },
  { id: 'friday', initial: 'V' },
  { id: 'saturday', initial: 'S' },
  { id: 'sunday', initial: 'D' },
]

const SWIPE_VARIANTS: Variants = {
  enter: (direction: number) => ({ x: direction * SWIPE_OFFSET_PX, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (direction: number) => ({ x: -direction * SWIPE_OFFSET_PX, opacity: 0 }),
}

const missingSummary = (date: string): DaySummary => ({ date, state: 'none', minPrice: null, flights: [] })

const levelOf = (price: number | null, thresholds: LevelThresholds | null): PriceLevel | null =>
  price === null || thresholds === null ? null : priceLevel(price, thresholds)

const barHeight = (price: number | null, range: PriceRange | null): number =>
  range === null ? barHeightPercent(null, 0, 0) : barHeightPercent(price, range.min, range.max)

const placementFor = (cell: GridCell, heightPercent: number, view: ViewMode): CSSProperties =>
  view === 'calendar'
    ? { gridColumnStart: cell.column + 1, gridRowStart: cell.row + 1 }
    : { height: `${heightPercent}%` }

const toDayView = (cell: GridCell, index: number, context: DayViewContext): DayView => {
  const summary = context.summaryByDate.get(cell.date) ?? missingSummary(cell.date)
  const isCheapest = cell.date === context.cheapestDate
  const priceText = summary.minPrice === null ? null : formatPrice(summary.minPrice, context.currency)
  const heightPercent = context.isLoading ? LOADING_BAR_PERCENT : barHeight(summary.minPrice, context.range)
  return {
    date: cell.date,
    dayNumber: index + 1,
    state: summary.state,
    level: levelOf(summary.minPrice, context.thresholds),
    price: summary.minPrice,
    isCheapest,
    label: context.isLoading
      ? formatDayTitle(cell.date)
      : dayAriaLabel(cell.date, priceText, isCheapest, summary.state),
    placement: placementFor(cell, heightPercent, context.view),
    layoutDelay: index * MORPH_STAGGER_SECONDS,
    entryDelay: (cell.column + cell.row) * ENTRY_STAGGER_SECONDS,
  }
}

const PriceStage = ({
  month,
  summaries,
  thresholds,
  range,
  cheapestDate,
  selectedDate,
  view,
  currency,
  isLoading,
  direction,
  dataVersion,
  onSelect,
}: PriceStageProps): React.JSX.Element => {
  const cells = useMemo(() => monthGrid(month), [month])
  const summaryByDate = useMemo(() => new Map(summaries.map((summary) => [summary.date, summary])), [summaries])
  const keyboard = useCalendarKeyboard({ cells, summaries, selectedDate, view, onSelect })
  const formatAmount = useCallback((amount: number) => formatPrice(amount, currency), [currency])

  const days = useMemo(
    () =>
      cells.map((cell, index) =>
        toDayView(cell, index, { summaryByDate, thresholds, range, cheapestDate, view, currency, isLoading }),
      ),
    [cells, summaryByDate, thresholds, range, cheapestDate, view, currency, isLoading],
  )
  const axisDays = useMemo(() => days.filter((day) => day.dayNumber % AXIS_STEP === 1), [days])

  const isChart = view === 'chart'
  const axisColumns: CSSProperties = { gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }
  const loader = isLoading ? (
    <motion.div
      key="loader"
      className={styles['loader']}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={LOADER_TRANSITION}
    >
      <PlaneLoader />
    </motion.div>
  ) : null

  return (
    <div className={styles['stage']}>
      <div aria-hidden="true" className={clsx(styles['weekdays'], { [styles['faded'] ?? '']: isChart })}>
        {WEEKDAY_HEADERS.map((weekday) => (
          <span key={weekday.id}>{weekday.initial}</span>
        ))}
      </div>
      <div className={styles['viewport']}>
        <AnimatePresence mode="popLayout" initial={false} custom={direction}>
          <motion.div
            key={month}
            className={styles['month']}
            custom={direction}
            variants={SWIPE_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            transition={SWIPE_TRANSITION}
          >
            <div
              role="group"
              aria-label={`Precios de ${monthLabel(month)}`}
              aria-busy={isLoading}
              className={clsx(styles['days'], {
                [styles['calendar'] ?? '']: !isChart,
                [styles['chart'] ?? '']: isChart,
              })}
            >
              {days.map((day) => (
                <DayPrice
                  key={day.date}
                  day={day}
                  view={view}
                  isSelected={day.date === selectedDate}
                  isLoading={isLoading}
                  dataVersion={dataVersion}
                  tabIndex={keyboard.getTabIndex(day.date)}
                  formatAmount={formatAmount}
                  buttonRef={keyboard.registerRef(day.date)}
                  onSelect={onSelect}
                  onKeyDown={keyboard.onKeyDown}
                />
              ))}
            </div>
            <div
              aria-hidden="true"
              className={clsx(styles['axis'], { [styles['axis-visible'] ?? '']: isChart })}
              style={axisColumns}
            >
              {axisDays.map((day) => (
                <span key={day.date} className={styles['tick']} style={{ gridColumnStart: day.dayNumber }}>
                  {day.dayNumber}
                </span>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
        <AnimatePresence>{loader}</AnimatePresence>
      </div>
    </div>
  )
}

export default PriceStage

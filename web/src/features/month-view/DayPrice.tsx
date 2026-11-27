import { useLayoutEffect, useState } from 'react'
import type { CSSProperties, KeyboardEvent } from 'react'
import clsx from 'clsx'
import { motion, useAnimationControls, useIsPresent, useReducedMotion } from 'motion/react'
import type { Variants } from 'motion/react'
import { AnimatedPrice, Skeleton, Tooltip } from '../../design-system'
import type { DayView } from '../../domain/dayView'
import type { DayState } from '../../domain/monthPrices'
import type { ViewMode } from '../../domain/searchState'
import styles from './DayPrice.module.css'

export interface DayPriceProps {
  day: DayView
  view: ViewMode
  isSelected: boolean
  isLoading: boolean
  dataVersion: number
  tabIndex: 0 | -1
  formatAmount: (amount: number) => string
  buttonRef: (el: HTMLButtonElement | null) => void
  onSelect: (date: string) => void
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>, date: string) => void
}

interface DayFigureProps {
  state: DayState
  price: number | null
  dataVersion: number
  formatAmount: (amount: number) => string
}

interface EntryPriceProps {
  value: number | null
  format: (amount: number) => string
}

const MORPH_SECONDS = 0.6
const MORPH_STAGGER_SECONDS = 0.012
const ENTRY_STAGGER_SECONDS = 0.045
const MORPH_EASE: [number, number, number, number] = [0.2, 0.8, 0.2, 1]
const POP_SECONDS = 0.5
const POP_EASE: [number, number, number, number] = [0.2, 0.9, 0.3, 1.25]
const ENTRY_PRICE_RATIO = 0.6
const SETTLED_PRICE_RATIO = 1

const ENTRY_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 10, scale: 0.85 },
  shown: (delay: number) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { delay, duration: POP_SECONDS, ease: POP_EASE },
  }),
}

const EntryPrice = ({ value, format }: EntryPriceProps): React.JSX.Element => {
  const [fromRatio, setFromRatio] = useState(ENTRY_PRICE_RATIO)

  if (value === null && fromRatio !== SETTLED_PRICE_RATIO) {
    setFromRatio(SETTLED_PRICE_RATIO)
  }

  return <AnimatedPrice value={value} format={format} fromRatio={fromRatio} className={styles['figure']} />
}

const DayFigure = ({ state, price, dataVersion, formatAmount }: DayFigureProps): React.JSX.Element | null => {
  if (state === 'past') return null
  if (state === 'error') return <span className={styles['figure']}>!</span>
  return <EntryPrice key={dataVersion} value={price} format={formatAmount} />
}

const DayPrice = ({
  day,
  view,
  isSelected,
  isLoading,
  dataVersion,
  tabIndex,
  formatAmount,
  buttonRef,
  onSelect,
  onKeyDown,
}: DayPriceProps): React.JSX.Element => {
  const controls = useAnimationControls()
  const prefersReducedMotion = useReducedMotion()
  const isPresent = useIsPresent()

  useLayoutEffect(() => {
    if (isLoading || prefersReducedMotion) return
    controls.set('hidden')
    void controls.start('shown')
  }, [controls, dataVersion, isLoading, prefersReducedMotion])

  const showsPrices = !isLoading
  const isInteractive = isPresent && !isLoading && day.state !== 'past'
  const placement: CSSProperties =
    view === 'calendar'
      ? { gridColumnStart: day.column + 1, gridRowStart: day.row + 1 }
      : { height: `${day.barHeightPercent}%` }
  const morphTransition = {
    duration: MORPH_SECONDS,
    ease: MORPH_EASE,
    delay: (day.dayNumber - 1) * MORPH_STAGGER_SECONDS,
  }
  const entryDelay = (day.column + day.row) * ENTRY_STAGGER_SECONDS
  const className = clsx(styles['day'], {
    [styles['bar'] ?? '']: view === 'chart',
    [styles['low'] ?? '']: showsPrices && day.level === 'low',
    [styles['mid'] ?? '']: showsPrices && day.level === 'mid',
    [styles['high'] ?? '']: showsPrices && day.level === 'high',
    [styles['none'] ?? '']: showsPrices && day.state === 'none',
    [styles['past'] ?? '']: showsPrices && day.state === 'past',
    [styles['error'] ?? '']: showsPrices && day.state === 'error',
    [styles['cheapest'] ?? '']: showsPrices && day.isCheapest,
    [styles['fairest'] ?? '']: showsPrices && day.isFairest,
    [styles['selected'] ?? '']: isSelected,
  })
  const showsFlag = view === 'chart' && showsPrices && day.flagLabel !== null && (day.isCheapest || isSelected)
  const showsFairMark = showsPrices && day.isFairest
  const numberMark =
    showsFairMark && view === 'calendar' ? (
      <span aria-hidden="true" className={styles['number-mark']}>
        ⚖
      </span>
    ) : null
  const content = isLoading ? (
    <Skeleton className={styles['skeleton']} />
  ) : (
    <>
      <span className={styles['number']}>
        {day.dayNumber}
        {numberMark}
      </span>
      <DayFigure state={day.state} price={day.price} dataVersion={dataVersion} formatAmount={formatAmount} />
    </>
  )

  const flag = showsFlag ? (
    <span aria-hidden="true" className={clsx(styles['flag'], { [styles['flag-raised'] ?? '']: day.isFairest })}>
      {day.flagLabel}
    </span>
  ) : null

  const fairMark =
    showsFairMark && view === 'chart' ? (
      <span aria-hidden="true" className={styles['fair-mark']}>
        ⚖
      </span>
    ) : null

  return (
    <div className={styles['slot']} style={placement}>
      <Tooltip content={day.tooltip} describesTrigger={false} disabled={view !== 'chart' || day.tooltip === null}>
        <motion.button
          ref={buttonRef}
          type="button"
          layout
          initial={false}
          animate={controls}
          variants={ENTRY_VARIANTS}
          custom={entryDelay}
          transition={{ layout: morphTransition }}
          className={className}
          aria-label={day.label}
          aria-pressed={isSelected}
          disabled={!isInteractive}
          tabIndex={tabIndex}
          onClick={() => onSelect(day.date)}
          onKeyDown={(event) => onKeyDown(event, day.date)}
        >
          {content}
        </motion.button>
      </Tooltip>
      {flag}
      {fairMark}
    </div>
  )
}

export default DayPrice

import { useMemo } from 'react'
import clsx from 'clsx'
import { useReducedMotion } from 'motion/react'
import { SUGGESTION_CYCLE_MS, suggestionsFor } from '../../domain/suggestedDestinations'
import { WELCOME_LEAD, WELCOME_STEPS, WELCOME_TITLE } from '../../domain/welcomeCopy'
import RouteDrawAnimation from './RouteDrawAnimation'
import useSuggestionCycle from './useSuggestionCycle'
import styles from './Welcome.module.css'

export interface WelcomeProps {
  origin: string
  onPick: (code: string) => void
}

const Welcome = ({ origin, onPick }: WelcomeProps): React.JSX.Element => {
  const reduced = useReducedMotion() === true
  const suggestions = useMemo(() => suggestionsFor(origin), [origin])
  const activeIndex = useSuggestionCycle(suggestions.length, SUGGESTION_CYCLE_MS, reduced)
  const active = suggestions[activeIndex]

  const chips = suggestions.map(({ code, name }, index) => (
    <button
      key={code}
      type="button"
      className={clsx(styles['chip'], { [styles['lit'] ?? '']: index === activeIndex })}
      onClick={() => onPick(code)}
    >
      {name} <span className={styles['code']}>{code}</span>
    </button>
  ))

  const steps = WELCOME_STEPS.map(({ id, label }, index) => (
    <li key={id} className={styles['step']}>
      <span className={styles['stepNumber']}>{index + 1}</span>
      {label}
    </li>
  ))

  return (
    <div className={styles['welcome']}>
      {active ? (
        <RouteDrawAnimation destinationName={active.name} destinationKey={active.code} cycleMs={SUGGESTION_CYCLE_MS} />
      ) : null}
      <h2 className={styles['title']}>{WELCOME_TITLE}</h2>
      <p className={styles['lead']}>{WELCOME_LEAD}</p>
      <div className={styles['chips']}>{chips}</div>
      <ol className={styles['steps']} aria-label="Pasos">
        {steps}
      </ol>
    </div>
  )
}

export default Welcome

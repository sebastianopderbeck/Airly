import { useId, useRef } from 'react'
import type { KeyboardEvent } from 'react'
import clsx from 'clsx'
import { MotionConfig, motion } from 'motion/react'
import styles from './SegmentedControl.module.css'

export interface SegmentedOption<T extends string> {
  value: T
  label: string
  disabled?: boolean
  title?: string
}

export interface SegmentedControlProps<T extends string> {
  options: ReadonlyArray<SegmentedOption<T>>
  value: T
  onChange: (value: T) => void
  ariaLabel: string
  size?: 'sm' | 'md'
}

const NEXT_KEYS = ['ArrowRight', 'ArrowDown']
const PREVIOUS_KEYS = ['ArrowLeft', 'ArrowUp']

const SegmentedControl = <T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  size = 'md',
}: SegmentedControlProps<T>): React.JSX.Element => {
  const instanceId = useId()
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([])

  const moveSelection = (fromIndex: number, step: 1 | -1): void => {
    for (let offset = 1; offset <= options.length; offset += 1) {
      const index = (fromIndex + step * offset + options.length * offset) % options.length
      const candidate = options[index]
      if (candidate && !candidate.disabled) {
        onChange(candidate.value)
        buttonRefs.current[index]?.focus()
        return
      }
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number): void => {
    if (NEXT_KEYS.includes(event.key)) {
      event.preventDefault()
      moveSelection(index, 1)
    } else if (PREVIOUS_KEYS.includes(event.key)) {
      event.preventDefault()
      moveSelection(index, -1)
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div
        role="radiogroup"
        aria-label={ariaLabel}
        className={clsx(styles['group'], { [styles['sm'] ?? '']: size === 'sm' })}
      >
        {options.map((option, index) => {
          const isActive = option.value === value
          return (
            <button
              key={option.value}
              ref={(element) => {
                buttonRefs.current[index] = element
              }}
              type="button"
              role="radio"
              aria-checked={isActive}
              tabIndex={isActive ? 0 : -1}
              disabled={option.disabled}
              title={option.title}
              className={clsx(styles['option'], { [styles['active'] ?? '']: isActive })}
              onClick={() => onChange(option.value)}
              onKeyDown={(event) => handleKeyDown(event, index)}
            >
              {isActive ? (
                <motion.span
                  layoutId={`${instanceId}-thumb`}
                  className={styles['thumb']}
                  transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
                />
              ) : null}
              <span className={styles['label']}>{option.label}</span>
            </button>
          )
        })}
      </div>
    </MotionConfig>
  )
}

export default SegmentedControl

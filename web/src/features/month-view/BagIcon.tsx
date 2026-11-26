import clsx from 'clsx'
import { bagIconStyle } from '../../domain/bagIndicator'
import type { BagIconMark, BagIndicatorKind } from '../../domain/bagIndicator'
import styles from './BagIcon.module.css'

export interface BagIconProps {
  kind: BagIndicatorKind
  size?: number
}

const DEFAULT_SIZE_PX = 18

const MARKS: Record<BagIconMark, React.JSX.Element> = {
  check: <path className={styles['mark']} d="M8.6 13.2l2.3 2.3 4.6-4.8" />,
  plus: <path className={styles['mark']} d="M12 9.8v6.4M8.8 13h6.4" />,
  slash: <path className={styles['mark']} d="M3.5 21.5L20.5 4.5" />,
  question: (
    <>
      <path d="M10.2 11.4a1.9 1.9 0 1 1 2.6 1.8c-.5.2-.8.6-.8 1.1v.4" />
      <circle className={styles['dot']} cx="12" cy="16.9" r="1" />
    </>
  ),
}

const BagIcon = ({ kind, size = DEFAULT_SIZE_PX }: BagIconProps): React.JSX.Element => {
  const { tone, mark, isDashed } = bagIconStyle(kind)

  return (
    <svg
      className={clsx(styles['icon'], {
        [styles['positive'] ?? '']: tone === 'positive',
        [styles['warning'] ?? '']: tone === 'warning',
        [styles['negative'] ?? '']: tone === 'negative',
        [styles['neutral'] ?? '']: tone === 'neutral',
        [styles['dashed'] ?? '']: isDashed,
      })}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path d="M8.5 6.5V5a1.5 1.5 0 0 1 1.5-1.5h4A1.5 1.5 0 0 1 15.5 5v1.5" />
      <rect className={styles['case']} x="4" y="6.5" width="16" height="13" rx="3" />
      <path d="M8 19.5v1.2M16 19.5v1.2" />
      {MARKS[mark]}
    </svg>
  )
}

export default BagIcon

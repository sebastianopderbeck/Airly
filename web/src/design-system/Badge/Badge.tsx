import type { ReactNode } from 'react'
import clsx from 'clsx'
import styles from './Badge.module.css'

export interface BadgeProps {
  tone: 'positive' | 'negative' | 'neutral' | 'warning'
  children: ReactNode
}

const Badge = ({ tone, children }: BadgeProps): React.JSX.Element => (
  <span
    className={clsx(styles['badge'], {
      [styles['positive'] ?? '']: tone === 'positive',
      [styles['negative'] ?? '']: tone === 'negative',
      [styles['neutral'] ?? '']: tone === 'neutral',
      [styles['warning'] ?? '']: tone === 'warning',
    })}
  >
    {children}
  </span>
)

export default Badge

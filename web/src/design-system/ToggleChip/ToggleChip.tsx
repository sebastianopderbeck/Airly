import type { ReactNode } from 'react'
import clsx from 'clsx'
import styles from './ToggleChip.module.css'

export interface ToggleChipProps {
  checked: boolean
  onClick: () => void
  role: 'radio' | 'switch'
  children: ReactNode
}

const ToggleChip = ({ checked, onClick, role, children }: ToggleChipProps): React.JSX.Element => (
  <button
    type="button"
    role={role}
    aria-checked={checked}
    className={clsx(styles['chip'], { [styles['on'] ?? '']: checked })}
    onClick={onClick}
  >
    {children}
  </button>
)

export default ToggleChip

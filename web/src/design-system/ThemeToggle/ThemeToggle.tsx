import type { MouseEvent } from 'react'
import type { Theme } from '../theme/theme'
import styles from './ThemeToggle.module.css'

interface ThemeToggleProps {
  theme: Theme
  onToggle: (origin: { x: number; y: number }) => void
}

const ThemeToggle = ({ theme, onToggle }: ThemeToggleProps): React.JSX.Element => {
  const isLight = theme === 'light'
  const label = isLight ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'
  const icon = isLight ? '☾' : '☀'

  const handleClick = (event: MouseEvent<HTMLButtonElement>): void => {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect()
    onToggle({ x: left + width / 2, y: top + height / 2 })
  }

  return (
    <button type="button" className={styles['toggle']} aria-label={label} onClick={handleClick}>
      {icon}
    </button>
  )
}

export default ThemeToggle

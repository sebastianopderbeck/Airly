import type { ButtonHTMLAttributes } from 'react'
import clsx from 'clsx'
import styles from './Button.module.css'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'icon'
  size?: 'sm' | 'md'
}

const Button = ({
  variant = 'primary',
  size = 'md',
  type = 'button',
  className,
  ...rest
}: ButtonProps): React.JSX.Element => (
  <button
    type={type}
    className={clsx(
      styles['button'],
      {
        [styles['primary'] ?? '']: variant === 'primary',
        [styles['secondary'] ?? '']: variant === 'secondary',
        [styles['ghost'] ?? '']: variant === 'ghost',
        [styles['icon'] ?? '']: variant === 'icon',
        [styles['sm'] ?? '']: size === 'sm',
      },
      className,
    )}
    {...rest}
  />
)

export default Button

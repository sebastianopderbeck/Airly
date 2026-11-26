import type { HTMLAttributes } from 'react'
import clsx from 'clsx'
import styles from './Card.module.css'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: 'sm' | 'md'
}

const Card = ({ padding = 'md', className, ...rest }: CardProps): React.JSX.Element => (
  <div
    className={clsx(
      styles['card'],
      { [styles['sm'] ?? '']: padding === 'sm', [styles['md'] ?? '']: padding === 'md' },
      className,
    )}
    {...rest}
  />
)

export default Card

import clsx from 'clsx'
import { useAnimatedNumber } from './useAnimatedNumber'
import styles from './AnimatedPrice.module.css'

export interface AnimatedPriceProps {
  value: number | null
  format: (n: number) => string
  fromRatio?: number
  className?: string
}

const AnimatedPrice = ({ value, format, fromRatio = 1, className }: AnimatedPriceProps): React.JSX.Element => {
  const displayed = useAnimatedNumber(value, fromRatio)

  return <span className={clsx(styles['price'], className)}>{displayed === null ? '—' : format(displayed)}</span>
}

export default AnimatedPrice

import { Tooltip } from '../../design-system'
import { bagIndicatorLabel } from '../../domain/bagIndicator'
import type { BagIndicatorView } from '../../domain/bagIndicator'
import BagIcon from './BagIcon'
import styles from './BagIndicator.module.css'

export interface BagIndicatorProps {
  bag: BagIndicatorView
}

const BagIndicator = ({ bag }: BagIndicatorProps): React.JSX.Element => {
  const content = (
    <>
      <strong className={styles['title']}>{bag.title}</strong>
      <span className={styles['detail']}>{bag.detail}</span>
    </>
  )

  return (
    <Tooltip content={content} describesTrigger={false}>
      <span tabIndex={0} role="img" aria-label={bagIndicatorLabel(bag)} className={styles['indicator']}>
        <BagIcon kind={bag.kind} />
      </span>
    </Tooltip>
  )
}

export default BagIndicator

import { BAG_LEGEND } from '../../domain/bagIndicator'
import BagIcon from './BagIcon'
import styles from './BagLegend.module.css'

const LEGEND_ICON_SIZE_PX = 14

const BagLegend = (): React.JSX.Element => (
  <p className={styles['legend']} aria-hidden="true">
    {BAG_LEGEND.map(({ kind, label }) => (
      <span key={kind} className={styles['item']}>
        <BagIcon kind={kind} size={LEGEND_ICON_SIZE_PX} />
        {label}
      </span>
    ))}
  </p>
)

export default BagLegend

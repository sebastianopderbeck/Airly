import clsx from 'clsx'
import styles from './Skeleton.module.css'

export interface SkeletonProps {
  className?: string
}

const Skeleton = ({ className }: SkeletonProps): React.JSX.Element => (
  <span aria-hidden="true" className={clsx(styles['skeleton'], className)} />
)

export default Skeleton

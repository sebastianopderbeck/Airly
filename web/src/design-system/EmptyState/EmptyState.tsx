import type { ReactNode } from 'react'
import styles from './EmptyState.module.css'

export interface EmptyStateProps {
  icon?: ReactNode
  title: string
  description?: string
  action?: ReactNode
}

const EmptyState = ({ icon, title, description, action }: EmptyStateProps): React.JSX.Element => (
  <div className={styles['empty']}>
    {icon ? <div className={styles['icon']}>{icon}</div> : null}
    <b className={styles['title']}>{title}</b>
    {description ? <p className={styles['description']}>{description}</p> : null}
    {action ? <div className={styles['action']}>{action}</div> : null}
  </div>
)

export default EmptyState

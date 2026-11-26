import type { ReactNode } from 'react'
import styles from './Field.module.css'

export interface FieldProps {
  label: string
  children: ReactNode
}

const Field = ({ label, children }: FieldProps): React.JSX.Element => (
  <label className={styles['field']}>
    <span className={styles['label']}>{label}</span>
    {children}
  </label>
)

export default Field

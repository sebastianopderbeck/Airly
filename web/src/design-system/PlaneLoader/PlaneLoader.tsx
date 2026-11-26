import styles from './PlaneLoader.module.css'

export interface PlaneLoaderProps {
  label?: string
}

const PlaneLoader = ({ label = 'Buscando en todos los proveedores…' }: PlaneLoaderProps): React.JSX.Element => (
  <div role="status" className={styles['loader']}>
    <svg className={styles['route']} viewBox="0 0 300 90" aria-hidden="true">
      <path d="M 30 70 Q 150 -10 270 70" className={styles['path']} />
    </svg>
    <svg className={styles['plane']} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M2 12 L22 3 L17 12 L22 21 Z" fill="currentColor" />
    </svg>
    <span className={styles['label']}>{label}</span>
  </div>
)

export default PlaneLoader

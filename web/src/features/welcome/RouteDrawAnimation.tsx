import type { CSSProperties } from 'react'
import styles from './Welcome.module.css'

export interface RouteDrawAnimationProps {
  destinationName: string
  destinationKey: string
  cycleMs: number
}

type RouteStyle = CSSProperties & Record<`--${string}`, string>

const ROUTE_PATH = 'M 40 80 C 110 0, 200 0, 270 62'
const PLANE_PATH =
  'M22.5 12c0-.8-.7-1.4-1.5-1.4h-5.2L10.6 3.2H8.4l2.6 7.4H5.6L3.8 8.2H2.2l1.1 3.8-1.1 3.8h1.6l1.8-2.4H11l-2.6 7.4h2.2l5.2-7.4H21c.8 0 1.5-.6 1.5-1.4z'
const PIN_PATH = 'M8 0a8 8 0 0 0-8 8c0 6 8 14 8 14s8-8 8-14a8 8 0 0 0-8-8zm0 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6z'

const RouteDrawAnimation = ({ destinationName, destinationKey, cycleMs }: RouteDrawAnimationProps): React.JSX.Element => {
  const routeStyle: RouteStyle = { '--route-path': `path("${ROUTE_PATH}")`, '--route-cycle': `${cycleMs}ms` }

  return (
    <div key={destinationKey} className={styles['hero']} style={routeStyle} aria-hidden="true">
      <svg className={styles['map']} viewBox="0 0 310 96" width="310" height="96">
        <path d={ROUTE_PATH} className={styles['track']} />
        <path d={ROUTE_PATH} className={styles['route']} pathLength="260" />
        <circle cx="40" cy="80" r="4" className={styles['origin']} />
      </svg>
      <svg className={styles['plane']} viewBox="0 0 24 24" width="22" height="22">
        <path d={PLANE_PATH} fill="currentColor" />
      </svg>
      <svg className={styles['pin']} viewBox="0 0 16 22" width="16" height="22">
        <path d={PIN_PATH} fill="currentColor" />
      </svg>
      <span className={styles['dest']}>{destinationName}</span>
    </div>
  )
}

export default RouteDrawAnimation

import { useReducedMotion } from 'motion/react'
import { boardTiles } from '../../domain/splitFlap'
import type { FlapTile } from '../../domain/splitFlap'
import { useSplitFlap } from './useSplitFlap'
import styles from './DepartureBoard.module.css'

export interface DepartureBoardProps {
  from: string
  to: string
  label?: string
}

const renderFlap = ({ id, char }: FlapTile): React.JSX.Element => (
  <span key={id} className={styles['flap']}>
    <span key={char} className={styles['face']}>
      {char}
    </span>
  </span>
)

const DepartureBoard = ({
  from,
  to,
  label = 'Buscando en todos los proveedores…',
}: DepartureBoardProps): React.JSX.Element => {
  const reduced = useReducedMotion() === true
  const shown = useSplitFlap(`${from}${to}`, { reduced })
  const tiles = boardTiles(shown, from.length)

  return (
    <div role="status" className={styles['board']}>
      <div aria-hidden="true" className={styles['row']}>
        {tiles.from.map(renderFlap)}
        <svg className={styles['plane']} viewBox="0 0 24 24">
          <path
            fill="currentColor"
            d="M22.5 12c0-.8-.7-1.4-1.5-1.4h-5.2L10.6 3.2H8.4l2.6 7.4H5.6L3.8 8.2H2.2l1.1 3.8-1.1 3.8h1.6l1.8-2.4H11l-2.6 7.4h2.2l5.2-7.4H21c.8 0 1.5-.6 1.5-1.4z"
          />
        </svg>
        {tiles.to.map(renderFlap)}
      </div>
      <span className={styles['label']}>{label}</span>
    </div>
  )
}

export default DepartureBoard

import { formatFxNote } from '../../domain/fxQuote'
import styles from './FxNote.module.css'

export interface FxNoteProps {
  tarjeta: number
  oficial: number
  updatedAt: string
}

const FxNote = ({ tarjeta, oficial, updatedAt }: FxNoteProps): React.JSX.Element => (
  <p className={styles['note']}>{formatFxNote({ tarjeta, oficial }, updatedAt)}</p>
)

export default FxNote

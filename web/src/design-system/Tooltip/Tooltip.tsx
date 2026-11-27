import { cloneElement } from 'react'
import type { ReactElement, ReactNode } from 'react'
import styles from './Tooltip.module.css'
import useTooltip from './useTooltip'

interface TooltipTriggerProps {
  'aria-describedby'?: string
}

export interface TooltipProps {
  content: ReactNode
  children: ReactElement<TooltipTriggerProps>
  describesTrigger?: boolean
  disabled?: boolean
}

const Tooltip = ({ content, children, describesTrigger = true, disabled = false }: TooltipProps): React.JSX.Element => {
  const { tooltipId, isOpen, bubbleRef, handlers } = useTooltip(disabled)
  const ownDescription = children.props['aria-describedby']
  const describedBy = ownDescription === undefined ? tooltipId : `${ownDescription} ${tooltipId}`
  const trigger = describesTrigger ? cloneElement(children, { 'aria-describedby': describedBy }) : children

  return (
    <span className={styles['anchor']} {...handlers}>
      {trigger}
      <span ref={bubbleRef} id={tooltipId} role="tooltip" hidden={!isOpen} className={styles['bubble']}>
        {content}
      </span>
    </span>
  )
}

export default Tooltip

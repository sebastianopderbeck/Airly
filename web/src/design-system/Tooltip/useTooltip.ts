import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { tooltipPlacement } from './tooltipPlacement'
import type { PlacementBox, TooltipSide } from './tooltipPlacement'

interface TooltipHandlers {
  onMouseEnter: () => void
  onMouseLeave: () => void
  onFocus: () => void
  onBlur: () => void
}

interface UseTooltipResult {
  tooltipId: string
  isOpen: boolean
  bubbleRef: RefObject<HTMLSpanElement | null>
  handlers: TooltipHandlers
}

const SHIFT_PROPERTY = '--tooltip-shift'
const DEFAULT_SIDE: TooltipSide = 'above'
const CLIPPING_OVERFLOWS: ReadonlySet<string> = new Set(['hidden', 'clip', 'auto', 'scroll'])

const clippingBounds = (element: HTMLElement): PlacementBox => {
  for (let ancestor = element.parentElement; ancestor !== null; ancestor = ancestor.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(ancestor)
    if (CLIPPING_OVERFLOWS.has(overflowX) || CLIPPING_OVERFLOWS.has(overflowY)) {
      const rect = ancestor.getBoundingClientRect()
      const left = rect.left + ancestor.clientLeft
      const top = rect.top + ancestor.clientTop
      return { left, top, right: left + ancestor.clientWidth, bottom: top + ancestor.clientHeight }
    }
  }
  const { clientWidth, clientHeight } = document.documentElement
  return { left: 0, top: 0, right: clientWidth, bottom: clientHeight }
}

const placeBubble = (bubble: HTMLElement): void => {
  bubble.style.setProperty(SHIFT_PROPERTY, '0px')
  bubble.dataset['side'] = DEFAULT_SIDE
  const { shift, side } = tooltipPlacement(bubble.getBoundingClientRect(), clippingBounds(bubble))
  bubble.style.setProperty(SHIFT_PROPERTY, `${shift}px`)
  bubble.dataset['side'] = side
}

const useTooltip = (disabled: boolean): UseTooltipResult => {
  const tooltipId = useId()
  const bubbleRef = useRef<HTMLSpanElement>(null)
  const [isHovered, setIsHovered] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const [isDismissed, setIsDismissed] = useState(false)
  const isOpen = (isHovered || isFocused) && !isDismissed && !disabled

  useLayoutEffect(() => {
    const bubble = bubbleRef.current
    if (isOpen && bubble !== null) placeBubble(bubble)
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    const dismissOnEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setIsDismissed(true)
    }
    document.addEventListener('keydown', dismissOnEscape)
    return () => document.removeEventListener('keydown', dismissOnEscape)
  }, [isOpen])

  const handlers: TooltipHandlers = {
    onMouseEnter: () => {
      setIsHovered(true)
      setIsDismissed(false)
    },
    onMouseLeave: () => setIsHovered(false),
    onFocus: () => {
      setIsFocused(true)
      setIsDismissed(false)
    },
    onBlur: () => setIsFocused(false),
  }

  return { tooltipId, isOpen, bubbleRef, handlers }
}

export default useTooltip

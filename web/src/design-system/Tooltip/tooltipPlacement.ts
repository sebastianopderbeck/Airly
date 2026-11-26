export interface PlacementBox {
  top: number
  right: number
  bottom: number
  left: number
}

export type TooltipSide = 'above' | 'below'

export interface TooltipPlacement {
  shift: number
  side: TooltipSide
}

const horizontalShift = (bubble: PlacementBox, bounds: PlacementBox): number => {
  if (bubble.left < bounds.left) return bounds.left - bubble.left
  if (bubble.right > bounds.right) return Math.max(bounds.right - bubble.right, bounds.left - bubble.left)
  return 0
}

export const tooltipPlacement = (bubble: PlacementBox, bounds: PlacementBox): TooltipPlacement => ({
  shift: horizontalShift(bubble, bounds),
  side: bubble.top < bounds.top ? 'below' : 'above',
})

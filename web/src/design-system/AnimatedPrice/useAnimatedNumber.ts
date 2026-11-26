import { useEffect, useRef, useState } from 'react'
import { animate, useReducedMotion } from 'motion/react'

const COUNT_DURATION_SECONDS = 0.55
const COUNT_EASE: [number, number, number, number] = [0.2, 0.8, 0.2, 1]

export const useAnimatedNumber = (value: number | null, fromRatio: number): number | null => {
  const reducedMotion = useReducedMotion()
  const [displayed, setDisplayed] = useState<number | null>(value === null ? null : value * fromRatio)
  const latest = useRef<number | null>(displayed)

  if (value === null && displayed !== null) {
    setDisplayed(null)
  }

  useEffect(() => {
    if (value === null || reducedMotion) {
      latest.current = value
      return undefined
    }
    const controls = animate(latest.current ?? value * fromRatio, value, {
      duration: COUNT_DURATION_SECONDS,
      ease: COUNT_EASE,
      onUpdate: (current) => {
        latest.current = current
        setDisplayed(current)
      },
    })
    return () => controls.stop()
  }, [value, reducedMotion, fromRatio])

  if (value === null) {
    return null
  }
  return Math.round(reducedMotion ? value : (displayed ?? value * fromRatio))
}

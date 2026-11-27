import { useEffect, useState } from 'react'
import { CYCLE_INTERVAL_MS, flapDelay, flapSequence, replaceChar } from '../../domain/splitFlap'

export interface SplitFlapOptions {
  random?: () => number
  reduced?: boolean
}

export const useSplitFlap = (
  target: string,
  { random = Math.random, reduced = false }: SplitFlapOptions = {},
): string => {
  const [board, setBoard] = useState({ target, shown: target })
  if (board.target !== target) setBoard({ target, shown: target })

  useEffect(() => {
    if (reduced) return undefined

    const timeouts = new Set<ReturnType<typeof setTimeout>>()

    const schedule = (action: () => void, delay: number): void => {
      const id = setTimeout(() => {
        timeouts.delete(id)
        action()
      }, delay)
      timeouts.add(id)
    }

    const showChar = (flapIndex: number, char: string) => (): void =>
      setBoard((current) =>
        current.target === target ? { target, shown: replaceChar(current.shown, flapIndex, char) } : current,
      )

    const playCycle = (): void => {
      Array.from(target).forEach((letter, flapIndex) => {
        flapSequence(letter, flapIndex, random).forEach((char, step) => {
          schedule(showChar(flapIndex, char), flapDelay(flapIndex, step))
        })
      })
    }

    playCycle()
    const cycle = setInterval(playCycle, CYCLE_INTERVAL_MS)

    return () => {
      clearInterval(cycle)
      timeouts.forEach(clearTimeout)
      timeouts.clear()
    }
  }, [target, random, reduced])

  return reduced || board.target !== target ? target : board.shown
}

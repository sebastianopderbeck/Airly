import { useEffect, useState } from 'react'

const useSuggestionCycle = (count: number, periodMs: number, reduced: boolean): number => {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (reduced || count < 2) return undefined
    const timer = setInterval(() => setIndex((current) => (current + 1) % count), periodMs)
    return () => clearInterval(timer)
  }, [count, periodMs, reduced])

  return reduced || count < 1 ? 0 : index % count
}

export default useSuggestionCycle

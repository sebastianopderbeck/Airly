import { useEffect, useState } from 'react'

const useNow = (tickMs: number): Date => {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), tickMs)
    return () => clearInterval(timer)
  }, [tickMs])

  return now
}

export default useNow

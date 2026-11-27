import { useState } from 'react'
import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig, useReducedMotion } from 'motion/react'

interface AppProvidersProps {
  children: ReactNode
}

const STALE_TIME_MS = 5 * 60 * 1000

const createQueryClient = (): QueryClient =>
  new QueryClient({
    defaultOptions: {
      queries: { staleTime: STALE_TIME_MS, retry: 1, refetchOnWindowFocus: false },
    },
  })

const AppProviders = ({ children }: AppProvidersProps): React.JSX.Element => {
  const [queryClient] = useState(createQueryClient)
  const prefersReducedMotion = useReducedMotion() === true

  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user" skipAnimations={prefersReducedMotion}>
        {children}
      </MotionConfig>
    </QueryClientProvider>
  )
}

export default AppProviders

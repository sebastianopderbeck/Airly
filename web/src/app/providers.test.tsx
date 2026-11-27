import { render, screen, waitFor } from '@testing-library/react'
import { MotionGlobalConfig } from 'motion'
import { motion } from 'motion/react'
import AppProviders from './providers'

const motionPreference = vi.hoisted(() => ({ prefersReduced: false }))

vi.mock('motion/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('motion/react')>()),
  useReducedMotion: (): boolean => motionPreference.prefersReduced,
}))

const LONG_FADE_SECONDS = 30
const SETTLE_MS = 100

const renderFade = (): HTMLElement => {
  render(
    <AppProviders>
      <motion.div
        data-testid="fade"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: LONG_FADE_SECONDS }}
      />
    </AppProviders>,
  )
  return screen.getByTestId('fade')
}

describe('AppProviders', () => {
  beforeEach(() => {
    MotionGlobalConfig.skipAnimations = false
  })

  afterEach(() => {
    MotionGlobalConfig.skipAnimations = true
    motionPreference.prefersReduced = false
  })

  it('shows Motion changes at once when the user prefers reduced motion', async () => {
    motionPreference.prefersReduced = true
    const fade = renderFade()
    await waitFor(() => expect(fade).toHaveStyle({ opacity: '1' }))
  })

  it('keeps Motion animations when the user does not prefer reduced motion', async () => {
    const fade = renderFade()
    await new Promise((resolve) => setTimeout(resolve, SETTLE_MS))
    expect(Number(fade.style.opacity)).toBeLessThan(1)
  })
})

import { act, renderHook } from '@testing-library/react'
import { useSplitFlap } from './useSplitFlap'

const firstLetter = (): number => 0

describe('useSplitFlap', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('spins the flaps through random letters', () => {
    const { result } = renderHook(() => useSplitFlap('BUEMAD', { random: firstLetter }))
    act(() => {
      vi.advanceTimersByTime(100)
    })
    expect(result.current).toBe('AAEMAD')
  })

  it('shows the codes as soon as reduced motion turns on mid-spin', () => {
    const { result, rerender } = renderHook(
      ({ reduced }: { reduced: boolean }) => useSplitFlap('BUEMAD', { random: firstLetter, reduced }),
      { initialProps: { reduced: false } },
    )
    act(() => {
      vi.advanceTimersByTime(100)
    })
    expect(result.current).not.toBe('BUEMAD')
    rerender({ reduced: true })
    expect(result.current).toBe('BUEMAD')
    expect(vi.getTimerCount()).toBe(0)
  })
})

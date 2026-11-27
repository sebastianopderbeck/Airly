import { act, renderHook } from '@testing-library/react'
import useSuggestionCycle from './useSuggestionCycle'

describe('useSuggestionCycle', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('advances every period and wraps back to zero', () => {
    const { result } = renderHook(() => useSuggestionCycle(3, 4000, false))
    expect(result.current).toBe(0)
    act(() => vi.advanceTimersByTime(4000))
    expect(result.current).toBe(1)
    act(() => vi.advanceTimersByTime(4000))
    expect(result.current).toBe(2)
    act(() => vi.advanceTimersByTime(4000))
    expect(result.current).toBe(0)
  })

  it('stays at zero with reduced motion', () => {
    const { result } = renderHook(() => useSuggestionCycle(3, 4000, true))
    act(() => vi.advanceTimersByTime(12000))
    expect(result.current).toBe(0)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('clears the interval on unmount', () => {
    const { unmount } = renderHook(() => useSuggestionCycle(3, 4000, false))
    expect(vi.getTimerCount()).toBe(1)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('stays at zero without suggestions', () => {
    const { result } = renderHook(() => useSuggestionCycle(0, 4000, false))
    act(() => vi.advanceTimersByTime(8000))
    expect(result.current).toBe(0)
  })
})

import { axisDayNumbers } from './chartAxis'

describe('axisDayNumbers', () => {
  it('labels every fifth day starting on the 1st', () => {
    expect(axisDayNumbers(31)).toEqual([1, 6, 11, 16, 21, 26, 31])
  })

  it('stops at the last day of shorter months', () => {
    expect(axisDayNumbers(30)).toEqual([1, 6, 11, 16, 21, 26])
    expect(axisDayNumbers(28)).toEqual([1, 6, 11, 16, 21, 26])
  })

  it('returns no ticks without days', () => {
    expect(axisDayNumbers(0)).toEqual([])
  })
})

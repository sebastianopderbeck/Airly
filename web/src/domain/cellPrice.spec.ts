import { COMPACT_PESOS_FROM, formatCellPrice } from './cellPrice'

describe('formatCellPrice', () => {
  it('keeps dollars in the full format', () => {
    expect(formatCellPrice(559, 'USD')).toBe('US$ 559')
    expect(formatCellPrice(1025, 'USD')).toBe('US$ 1.025')
  })

  it('keeps pesos below a million in the full format', () => {
    expect(formatCellPrice(948600, 'ARS')).toBe('$ 948.600')
    expect(formatCellPrice(COMPACT_PESOS_FROM - 1, 'ARS')).toBe('$ 999.999')
  })

  it('shows pesos from a million in millions with up to two decimals', () => {
    expect(formatCellPrice(COMPACT_PESOS_FROM, 'ARS')).toBe('$ 1 M')
    expect(formatCellPrice(1180888, 'ARS')).toBe('$ 1,18 M')
    expect(formatCellPrice(2938488, 'ARS')).toBe('$ 2,94 M')
    expect(formatCellPrice(12345678, 'ARS')).toBe('$ 12,35 M')
  })

  it('drops trailing zero decimals', () => {
    expect(formatCellPrice(1500000, 'ARS')).toBe('$ 1,5 M')
    expect(formatCellPrice(1999000, 'ARS')).toBe('$ 2 M')
  })
})

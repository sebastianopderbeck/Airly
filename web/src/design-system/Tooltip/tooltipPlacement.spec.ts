import { tooltipPlacement } from './tooltipPlacement'

const box = (left: number, right: number, top = 100, bottom = 140) => ({ left, right, top, bottom })

const BOUNDS = box(0, 400, 0, 600)

describe('tooltipPlacement', () => {
  it('keeps a centered tooltip that fits where it is', () => {
    expect(tooltipPlacement(box(100, 300), BOUNDS)).toEqual({ shift: 0, side: 'above' })
  })

  it('pushes a tooltip that overflows on the left back inside', () => {
    expect(tooltipPlacement(box(-40, 160), BOUNDS)).toEqual({ shift: 40, side: 'above' })
  })

  it('pulls a tooltip that overflows on the right back inside', () => {
    expect(tooltipPlacement(box(300, 450), BOUNDS)).toEqual({ shift: -50, side: 'above' })
  })

  it('aligns a tooltip wider than the bounds with their left edge', () => {
    expect(tooltipPlacement(box(-20, 480), BOUNDS).shift).toBe(20)
    expect(tooltipPlacement(box(10, 510), BOUNDS).shift).toBe(-10)
  })

  it('flips below when there is no room above', () => {
    expect(tooltipPlacement(box(100, 300, -12, 40), BOUNDS)).toEqual({ shift: 0, side: 'below' })
  })
})

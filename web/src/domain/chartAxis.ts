const AXIS_STEP = 5

export const axisDayNumbers = (dayCount: number): number[] =>
  Array.from({ length: dayCount }, (_, offset) => offset + 1).filter((day) => day % AXIS_STEP === 1)

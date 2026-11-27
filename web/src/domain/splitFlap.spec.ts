import {
  BASE_SPINS,
  FLAP_ALPHABET,
  boardTiles,
  flapDelay,
  flapSequence,
  randomLetter,
  replaceChar,
  spinCount,
} from './splitFlap'

const sequenceOf = (values: number[]): (() => number) => {
  let position = 0
  return () => values[position++ % values.length] ?? 0
}

describe('splitFlap', () => {
  it('spins 6 times on the first flap and 2 more on each next one', () => {
    expect([0, 1, 2, 5].map(spinCount)).toEqual([BASE_SPINS, 8, 10, 16])
  })

  it('maps the random generator onto the alphabet', () => {
    expect(randomLetter(() => 0)).toBe('A')
    expect(randomLetter(() => 0.999999)).toBe('Z')
    expect(randomLetter(() => 1)).toBe('A')
  })

  it('ends every sequence on the target letter after the spins', () => {
    const sequence = flapSequence('M', 2, sequenceOf([0.1, 0.5]))
    expect(sequence).toHaveLength(spinCount(2) + 1)
    expect(sequence.at(-1)).toBe('M')
    expect(sequence.slice(0, -1).every((letter) => FLAP_ALPHABET.includes(letter))).toBe(true)
  })

  it('is deterministic for the same generator', () => {
    expect(flapSequence('B', 0, sequenceOf([0.3, 0.7]))).toEqual(flapSequence('B', 0, sequenceOf([0.3, 0.7])))
  })

  it('staggers flaps by 60 ms and steps by 90 ms', () => {
    expect(flapDelay(0, 0)).toBe(0)
    expect(flapDelay(2, 3)).toBe(2 * 60 + 3 * 90)
  })

  it('replaces one character', () => {
    expect(replaceChar('BUEMAD', 3, 'X')).toBe('BUEXAD')
  })

  it('splits shown characters into origin and destination tiles with unique ids', () => {
    const tiles = boardTiles('BUEMAD', 3)
    expect(tiles.from.map((tile) => tile.char).join('')).toBe('BUE')
    expect(tiles.to.map((tile) => tile.char).join('')).toBe('MAD')
    const ids = [...tiles.from, ...tiles.to].map((tile) => tile.id)
    expect(new Set(ids).size).toBe(6)
  })
})

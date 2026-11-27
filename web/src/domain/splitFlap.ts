export const FLAP_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
export const BASE_SPINS = 6
export const EXTRA_SPINS_PER_FLAP = 2
export const SPIN_INTERVAL_MS = 90
export const FLAP_STAGGER_MS = 60
export const CYCLE_INTERVAL_MS = 2800

export interface FlapTile {
  id: string
  char: string
}

export interface BoardTiles {
  from: FlapTile[]
  to: FlapTile[]
}

export const spinCount = (flapIndex: number): number => BASE_SPINS + EXTRA_SPINS_PER_FLAP * flapIndex

export const randomLetter = (random: () => number): string =>
  FLAP_ALPHABET.charAt(Math.floor(random() * FLAP_ALPHABET.length) % FLAP_ALPHABET.length)

export const flapSequence = (target: string, flapIndex: number, random: () => number): string[] => [
  ...Array.from({ length: spinCount(flapIndex) }, () => randomLetter(random)),
  target,
]

export const flapDelay = (flapIndex: number, step: number): number =>
  flapIndex * FLAP_STAGGER_MS + step * SPIN_INTERVAL_MS

export const replaceChar = (text: string, index: number, char: string): string =>
  `${text.slice(0, index)}${char}${text.slice(index + 1)}`

export const boardTiles = (shown: string, fromLength: number): BoardTiles => {
  const tile = (side: string, offset: number) => (char: string, position: number): FlapTile => ({
    id: `${side}-${position + offset}`,
    char,
  })
  const chars = Array.from(shown)
  return {
    from: chars.slice(0, fromLength).map(tile('from', 0)),
    to: chars.slice(fromLength).map(tile('to', fromLength)),
  }
}

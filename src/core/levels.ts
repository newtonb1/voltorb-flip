export interface LevelConfig {
  twos: number
  threes: number
  voltorbs: number
}

export const LEVELS: readonly (readonly LevelConfig[])[] = [
  [
    { twos: 3, threes: 1, voltorbs: 6 },
    { twos: 0, threes: 3, voltorbs: 6 },
    { twos: 5, threes: 0, voltorbs: 6 },
    { twos: 2, threes: 2, voltorbs: 6 },
    { twos: 4, threes: 1, voltorbs: 6 },
  ],
  [
    { twos: 1, threes: 3, voltorbs: 7 },
    { twos: 6, threes: 0, voltorbs: 7 },
    { twos: 3, threes: 2, voltorbs: 7 },
    { twos: 0, threes: 4, voltorbs: 7 },
    { twos: 5, threes: 1, voltorbs: 7 },
  ],
  [
    { twos: 2, threes: 3, voltorbs: 8 },
    { twos: 7, threes: 0, voltorbs: 8 },
    { twos: 4, threes: 2, voltorbs: 8 },
    { twos: 1, threes: 4, voltorbs: 8 },
    { twos: 6, threes: 1, voltorbs: 8 },
  ],
  [
    { twos: 3, threes: 3, voltorbs: 8 },
    { twos: 0, threes: 5, voltorbs: 8 },
    { twos: 8, threes: 0, voltorbs: 10 },
    { twos: 5, threes: 2, voltorbs: 10 },
    { twos: 2, threes: 4, voltorbs: 10 },
  ],
  [
    { twos: 7, threes: 1, voltorbs: 10 },
    { twos: 4, threes: 3, voltorbs: 10 },
    { twos: 1, threes: 5, voltorbs: 10 },
    { twos: 9, threes: 0, voltorbs: 10 },
    { twos: 6, threes: 2, voltorbs: 10 },
  ],
  [
    { twos: 3, threes: 4, voltorbs: 10 },
    { twos: 0, threes: 6, voltorbs: 10 },
    { twos: 8, threes: 1, voltorbs: 10 },
    { twos: 5, threes: 3, voltorbs: 10 },
    { twos: 2, threes: 5, voltorbs: 10 },
  ],
  [
    { twos: 7, threes: 2, voltorbs: 10 },
    { twos: 4, threes: 4, voltorbs: 10 },
    { twos: 1, threes: 6, voltorbs: 13 },
    { twos: 9, threes: 1, voltorbs: 13 },
    { twos: 6, threes: 3, voltorbs: 10 },
  ],
  [
    { twos: 0, threes: 7, voltorbs: 10 },
    { twos: 8, threes: 2, voltorbs: 10 },
    { twos: 5, threes: 4, voltorbs: 10 },
    { twos: 2, threes: 6, voltorbs: 10 },
    { twos: 7, threes: 3, voltorbs: 10 },
  ],
]

export function payout(config: LevelConfig): number {
  return 2 ** config.twos * 3 ** config.threes
}

export function onesCount(config: LevelConfig): number {
  return 25 - config.twos - config.threes - config.voltorbs
}

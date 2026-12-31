import { Bubble } from './models/bubble'
import { BOARD_HEIGHT } from './models/consts'
import type { Game } from './models/game'

export const INITIAL_TICK_RATE = 5200 as const

export const MAX_OLD_GAMES = 1000 as const

// The stored history: the best scores rather than the latest, so the cap can't evict a highscore.
// 0-score games (never started, or abandoned before scoring) don't count as played and aren't kept.
export function keepBestGames<T extends Game>(games: readonly T[]): T[] {
  return games
    .filter((game) => game.score > 0)
    .toSorted((a, b) => b.score - a.score)
    .slice(0, MAX_OLD_GAMES)
}

export function calcGroupScore(n: number): number {
  return n + (n - 2) ** 2
}

const posKey = (x: number, y: number): string => `${x.toString()},${y.toString()}`

export function isGameOver(bubbles: readonly Bubble[]): boolean {
  return bubbles.some((b) => b.y + 1 >= BOARD_HEIGHT)
}

export function calcTickRate(score: number): number {
  // 1 ms faster per point
  return Math.max(1500, INITIAL_TICK_RATE - score)
}

export function findFloodFillGroup(bubbles: readonly Bubble[], key: string): Set<string> {
  const clickedBubble = bubbles.find((b) => b.key === key)
  if (clickedBubble == null || clickedBubble.type !== 'normal') {
    return new Set()
  }
  const { color } = clickedBubble
  const byPos = new Map(bubbles.map((b) => [posKey(b.x, b.y), b]))
  const stack: Bubble[] = [clickedBubble]
  const seenKeys = new Set<string>()
  while (stack.length > 0) {
    const bubble = stack.pop()
    if (bubble == null || seenKeys.has(bubble.key)) continue
    seenKeys.add(bubble.key)
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const neighbor = byPos.get(posKey(bubble.x + dx, bubble.y + dy))
      if (
        neighbor != null &&
        neighbor.color === color &&
        neighbor.type === 'normal' &&
        !seenKeys.has(neighbor.key)
      ) {
        stack.push(neighbor)
      }
    }
  }
  return seenKeys.size >= 3 ? seenKeys : new Set()
}

export function applyBombClick(bubbles: readonly Bubble[], bomb: Bubble): readonly Bubble[] {
  return bubbles.filter(
    (bubble) =>
      bubble.key !== bomb.key && !(bubble.color === bomb.color && bubble.type === 'normal')
  )
}

export function applyGravity(bubbles: readonly Bubble[]): readonly Bubble[] {
  let sortedBubbles = bubbles.toSorted((a, b) => a.y - b.y)
  let changed = true
  while (changed) {
    changed = false
    const occupied = new Set(sortedBubbles.map((b) => posKey(b.x, b.y)))
    sortedBubbles = sortedBubbles.map((bubble) => {
      if (bubble.y > 0 && !occupied.has(posKey(bubble.x, bubble.y - 1))) {
        changed = true
        return Bubble.parse({ ...bubble, y: bubble.y - 1, animation: 'fall' } satisfies Bubble)
      }
      return bubble
    })
  }
  return sortedBubbles
}

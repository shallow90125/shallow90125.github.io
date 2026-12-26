export type Scroll = Readonly<{ distance: number; hold: number; scrolled: number }>

export const computeProgress = (scroll: Scroll): number => {
  const { distance, hold, scrolled } = scroll
  return Math.min(Math.max((scrolled - hold) / (distance - hold), 0), 1)
}

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest

  describe('computeProgress', () => {
    it.each([-50, 0, 450, 900])('最初の 1 画面分 (%d) では何も起きない', (scrolled) => {
      expect(computeProgress({ distance: 1800, hold: 900, scrolled })).toBe(0)
    })

    it('次の 1 画面分で 0 から 1 まで進む', () => {
      expect(computeProgress({ distance: 1800, hold: 900, scrolled: 1350 })).toBe(0.5)
      expect(computeProgress({ distance: 1800, hold: 900, scrolled: 1800 })).toBe(1)
    })

    it('通り過ぎた後は 1 のまま', () => {
      expect(computeProgress({ distance: 1800, hold: 900, scrolled: 5000 })).toBe(1)
    })
  })
}

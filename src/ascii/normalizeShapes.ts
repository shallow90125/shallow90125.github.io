export const normalizeShapes = (shapes: readonly (readonly number[])[]): readonly number[][] => {
  const peak = Math.max(...shapes.flat())
  return shapes.map((shape) => shape.map((ink) => (peak === 0 ? 0 : ink / peak)))
}

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest

  describe('normalizeShapes', () => {
    it('最も濃い領域が 1 になるよう全体を揃える', () => {
      expect(
        normalizeShapes([
          [0, 0.25],
          [0.5, 0.1],
        ])
      ).toEqual([
        [0, 0.5],
        [1, 0.2],
      ])
    })

    it('すべて空白なら 0 のまま返す', () => {
      expect(normalizeShapes([[0, 0]])).toEqual([[0, 0]])
    })
  })
}

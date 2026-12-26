export type Closing = Readonly<{
  iconSize: number
  progress: number
  reach: number
  side: number
}>

export type Circle = Readonly<{ radius: number; scale: number }>

export const computeCircle = (closing: Closing): Circle => {
  const { iconSize, progress, reach, side } = closing
  const diameter = reach * (iconSize / reach) ** progress
  const scale = Math.min(diameter / side, 1)
  return { radius: diameter / scale / 2, scale }
}

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest

  describe('computeCircle', () => {
    const square = { iconSize: 200, reach: Math.hypot(800, 800), side: 800 }

    it('スクロール前は絵が等倍で、円が画面の角まで覆う', () => {
      const circle = computeCircle({ ...square, progress: 0 })
      expect(circle.scale).toBe(1)
      expect(circle.radius).toBeCloseTo(square.reach / 2)
    })

    it('円が絵より大きい間は、絵を等倍のまま円だけ閉じる', () => {
      const circle = computeCircle({ ...square, progress: 0.1 })
      expect(circle.scale).toBe(1)
      expect(circle.radius).toBeLessThan(square.reach / 2)
      expect(circle.radius).toBeGreaterThan(square.side / 2)
    })

    it('円が絵の幅に届いた後は、円が絵に内接したまま一緒に縮む', () => {
      const circle = computeCircle({ ...square, progress: 0.5 })
      expect(circle.scale).toBeLessThan(1)
      expect(circle.radius).toBeCloseTo(square.side / 2)
    })

    it.each([
      { reach: Math.hypot(1280, 800), side: 1280 },
      { reach: Math.hypot(390, 844), side: 844 },
      { reach: Math.hypot(800, 800), side: 800 },
    ])('一辺 $side の絵が、最後はアイコンの大きさの円になる', ({ reach, side }) => {
      const circle = computeCircle({ iconSize: 200, progress: 1, reach, side })
      expect(side * circle.scale).toBeCloseTo(200)
      expect(circle.radius * circle.scale * 2).toBeCloseTo(200)
    })
  })
}

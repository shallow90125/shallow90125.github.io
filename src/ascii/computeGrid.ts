export type Viewport = Readonly<{ height: number; pixelRatio: number; width: number }>

export type Grid = Readonly<{
  cellHeight: number
  cellWidth: number
  columns: number
  pixelHeight: number
  pixelWidth: number
  rows: number
}>

export const computeGrid = (viewport: Viewport & Readonly<{ screenHeight: number }>): Grid => {
  const ratio = Math.min(viewport.pixelRatio, 2)
  const pixelWidth = Math.round(viewport.width * ratio)
  const pixelHeight = Math.round(viewport.height * ratio)
  const cellCssWidth = Math.min(Math.max(viewport.screenHeight / 180, 5), 9)
  const cellWidth = Math.round(cellCssWidth * ratio)
  const cellHeight = Math.round(cellCssWidth * ratio * 1.7)
  return {
    cellHeight,
    cellWidth,
    columns: Math.ceil(pixelWidth / cellWidth),
    pixelHeight,
    pixelWidth,
    rows: Math.ceil(pixelHeight / cellHeight),
  }
}

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest

  describe('computeGrid', () => {
    it('画面全体を覆うだけの列数と行数を返す', () => {
      const grid = computeGrid({ height: 900, pixelRatio: 1, screenHeight: 900, width: 1440 })
      expect(grid.columns * grid.cellWidth).toBeGreaterThanOrEqual(1440)
      expect(grid.rows * grid.cellHeight).toBeGreaterThanOrEqual(900)
      expect((grid.columns - 1) * grid.cellWidth).toBeLessThan(1440)
      expect((grid.rows - 1) * grid.cellHeight).toBeLessThan(900)
    })

    it('セルの寸法を整数ピクセルにする', () => {
      const grid = computeGrid({ height: 811, pixelRatio: 1.5, screenHeight: 811, width: 377 })
      expect(Number.isInteger(grid.cellWidth)).toBe(true)
      expect(Number.isInteger(grid.cellHeight)).toBe(true)
    })

    it('高解像度の画面でもピクセル比を 2 までに抑える', () => {
      const grid = computeGrid({ height: 800, pixelRatio: 3, screenHeight: 800, width: 400 })
      expect(grid.pixelWidth).toBe(800)
      expect(grid.pixelHeight).toBe(1600)
    })

    it('画面の高さが同じなら、枠の大きさや縦横が違っても文字の大きさは変わらない', () => {
      const full = computeGrid({ height: 900, pixelRatio: 1, screenHeight: 900, width: 1440 })
      const circle = computeGrid({ height: 1698, pixelRatio: 1, screenHeight: 900, width: 1698 })
      expect(circle.cellWidth).toBe(full.cellWidth)
      expect(circle.cellHeight).toBe(full.cellHeight)
    })

    it('小さな画面でも文字が潰れない幅を保つ', () => {
      const grid = computeGrid({ height: 320, pixelRatio: 1, screenHeight: 320, width: 240 })
      expect(grid.cellWidth).toBeGreaterThanOrEqual(5)
    })
  })
}

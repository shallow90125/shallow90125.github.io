export type Bitmap = Readonly<{ data: Uint8ClampedArray; height: number; width: number }>

export const measureGlyph = (bitmap: Bitmap): readonly number[] => {
  const regionWidth = bitmap.width / 2
  const regionHeight = bitmap.height / 3
  const inks = [0, 0, 0, 0, 0, 0]
  const areas = [0, 0, 0, 0, 0, 0]
  for (let y = 0; y < bitmap.height; y += 1) {
    for (let x = 0; x < bitmap.width; x += 1) {
      const region = Math.floor(y / regionHeight) * 2 + Math.floor(x / regionWidth)
      inks[region] += (bitmap.data[(y * bitmap.width + x) * 4 + 3] ?? 0) / 255
      areas[region] += 1
    }
  }
  return inks.map((ink, region) => ink / Math.max(areas[region] ?? 0, 1))
}

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest

  const createBitmap = (rows: readonly string[]): Bitmap => ({
    data: Uint8ClampedArray.from(
      rows.flatMap((row) => row.split('').flatMap((dot) => [255, 255, 255, dot === '#' ? 255 : 0]))
    ),
    height: rows.length,
    width: rows[0]?.length ?? 0,
  })

  describe('measureGlyph', () => {
    it('空白はすべての領域が 0 になる', () => {
      expect(measureGlyph(createBitmap(['..', '..', '..']))).toEqual([0, 0, 0, 0, 0, 0])
    })

    it('左上から右下の順に 6 領域の濃さを返す', () => {
      expect(measureGlyph(createBitmap(['#.', '.#', '##']))).toEqual([1, 0, 0, 1, 1, 1])
    })

    it('領域内のインクの割合を返す', () => {
      const bitmap = createBitmap(['##..', '....', '....', '....', '...#', '....'])
      expect(measureGlyph(bitmap)).toEqual([0.5, 0, 0, 0, 0, 0.25])
    })
  })
}

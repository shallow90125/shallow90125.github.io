import type { Grid } from './computeGrid'
import { measureGlyph } from './measureGlyph'
import { normalizeShapes } from './normalizeShapes'

export type GlyphAtlas = Readonly<{ canvas: HTMLCanvasElement; shapes: Float32Array }>

const FONT_FAMILY = 'ui-monospace, Menlo, Consolas, "DejaVu Sans Mono", monospace'

export const createGlyphAtlas = (glyphs: readonly string[], grid: Grid): GlyphAtlas => {
  const canvas = document.createElement('canvas')
  canvas.width = grid.cellWidth * glyphs.length
  canvas.height = grid.cellHeight
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Canvas 2D is unavailable')

  context.font = `600 100px ${FONT_FAMILY}`
  const fontSize = (grid.cellWidth / context.measureText('M').width) * 100
  context.font = `600 ${fontSize}px ${FONT_FAMILY}`
  context.fillStyle = '#fff'
  context.textAlign = 'center'
  context.textBaseline = 'alphabetic'

  const measured = glyphs.map((glyph, index) => {
    const left = index * grid.cellWidth
    context.save()
    context.beginPath()
    context.rect(left, 0, grid.cellWidth, grid.cellHeight)
    context.clip()
    context.fillText(glyph, left + grid.cellWidth / 2, grid.cellHeight * 0.76)
    context.restore()
    return measureGlyph(context.getImageData(left, 0, grid.cellWidth, grid.cellHeight))
  })

  return { canvas, shapes: Float32Array.from(normalizeShapes(measured).flat()) }
}

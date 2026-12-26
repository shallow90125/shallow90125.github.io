import cellsSource from './cells.frag.glsl?raw'
import { computeGrid } from './computeGrid'
import { createGlyphAtlas } from './createGlyphAtlas'
import { createProgram } from './createProgram'
import printSource from './print.frag.glsl?raw'
import { readPixels } from './readPixels'

const GLYPHS = Array.from({ length: 95 }, (_, index) => String.fromCharCode(32 + index)).filter(
  (glyph) => !'|[]'.includes(glyph)
)
const REVEAL_SECONDS = 4.5

export const startAscii = (
  canvas: HTMLCanvasElement,
  photo: HTMLImageElement,
  onLost: () => void
): void => {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false })
  if (!gl) throw new Error('WebGL2 is unavailable')

  const cells = createProgram(gl, cellsSource)
  const print = createProgram(gl, printSource)
  const photoTexture = gl.createTexture()
  const atlasTexture = gl.createTexture()
  const cellTexture = gl.createTexture()
  const framebuffer = gl.createFramebuffer()
  const stillness = matchMedia('(prefers-reduced-motion: reduce)')

  const measure = () =>
    computeGrid({
      height: canvas.clientHeight,
      pixelRatio: devicePixelRatio,
      screenHeight: innerHeight,
      width: canvas.clientWidth,
    })

  let grid = measure()
  let time = 0
  let previous = performance.now()
  let request = 0

  gl.bindVertexArray(gl.createVertexArray())
  gl.bindTexture(gl.TEXTURE_2D, photoTexture)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, readPixels(photo))
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT)

  const resize = () => {
    grid = measure()
    canvas.width = grid.pixelWidth
    canvas.height = grid.pixelHeight

    const atlas = createGlyphAtlas(GLYPHS, grid)
    gl.bindTexture(gl.TEXTURE_2D, atlasTexture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, atlas.canvas)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)

    gl.bindTexture(gl.TEXTURE_2D, cellTexture)
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA8,
      grid.columns,
      grid.rows,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null
    )
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, cellTexture, 0)

    gl.useProgram(cells.handle)
    gl.uniform3fv(cells.locate('uShapes'), atlas.shapes)
    for (const program of [cells, print]) {
      gl.useProgram(program.handle)
      gl.uniform2f(program.locate('uCell'), grid.cellWidth, grid.cellHeight)
      gl.uniform2f(program.locate('uView'), grid.pixelWidth, grid.pixelHeight)
    }
    gl.uniform1i(print.locate('uAtlas'), 1)
  }

  const timeLocation = cells.locate('uTime')
  const revealLocation = cells.locate('uReveal')
  const motionLocation = cells.locate('uMotion')
  const flareLocation = print.locate('uFlare')

  const draw = (shownTime: number, reveal: number, motion: number) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    gl.viewport(0, 0, grid.columns, grid.rows)
    gl.useProgram(cells.handle)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, photoTexture)
    gl.uniform1f(timeLocation, shownTime)
    gl.uniform1f(revealLocation, reveal)
    gl.uniform1f(motionLocation, motion)
    gl.drawArrays(gl.TRIANGLES, 0, 3)

    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, grid.pixelWidth, grid.pixelHeight)
    gl.useProgram(print.handle)
    gl.uniform1f(flareLocation, Math.max(1 - reveal, 0))
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, atlasTexture)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, cellTexture)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  const animate = (now: number) => {
    const elapsed = Math.min(Math.max((now - previous) / 1000, 0), 0.1)
    previous = now
    time += elapsed
    draw(time, 0.15 + (time / REVEAL_SECONDS) * 0.85, 1)
    request = requestAnimationFrame(animate)
  }

  const play = () => {
    cancelAnimationFrame(request)
    if (stillness.matches) {
      draw(0, 2, 0)
      return
    }
    previous = performance.now()
    request = requestAnimationFrame(animate)
  }

  const refresh = () => {
    if (canvas.clientWidth === 0 || canvas.clientHeight === 0) return
    const { pixelHeight, pixelWidth } = measure()
    if (pixelHeight === grid.pixelHeight && pixelWidth === grid.pixelWidth) return
    resize()
    play()
  }

  addEventListener('resize', refresh)
  canvas.addEventListener('webglcontextlost', () => {
    cancelAnimationFrame(request)
    onLost()
  })
  stillness.addEventListener('change', play)

  resize()
  play()
  new ResizeObserver(refresh).observe(canvas)
}

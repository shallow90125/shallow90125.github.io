export type Program = Readonly<{
  handle: WebGLProgram
  locate: (name: string) => WebGLUniformLocation | null
}>

const VERTEX_SOURCE = `#version 300 es
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`

export const createProgram = (gl: WebGL2RenderingContext, fragmentSource: string): Program => {
  const handle = gl.createProgram()
  const sources = [
    { source: VERTEX_SOURCE, type: gl.VERTEX_SHADER },
    { source: fragmentSource, type: gl.FRAGMENT_SHADER },
  ]
  for (const { source, type } of sources) {
    const shader = gl.createShader(type)
    if (!shader) throw new Error('Shader could not be created')
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) ?? 'Shader compilation failed')
    }
    gl.attachShader(handle, shader)
  }
  gl.linkProgram(handle)
  if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(handle) ?? 'Program linking failed')
  }
  return { handle, locate: (name) => gl.getUniformLocation(handle, name) }
}

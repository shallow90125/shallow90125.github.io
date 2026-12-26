#version 300 es
precision highp float;
precision highp int;

uniform sampler2D uCells;
uniform sampler2D uAtlas;
uniform vec2 uCell;
uniform vec2 uView;
uniform float uFlare;

out vec4 outColor;

void main() {
  vec2 pixel = vec2(gl_FragCoord.x, uView.y - gl_FragCoord.y);
  ivec2 cell = ivec2(floor(pixel / uCell));
  ivec2 inside = ivec2(floor(mod(pixel, uCell)));
  vec4 glyph = texelFetch(uCells, cell, 0);
  int index = int(glyph.a * 255.0 + 0.5);
  float ink = texelFetch(uAtlas, ivec2(index * int(uCell.x) + inside.x, inside.y), 0).a;

  vec2 uv = pixel / (uCell * vec2(textureSize(uCells, 0)));
  vec3 near = textureLod(uCells, uv, 1.5).rgb;
  vec3 far = textureLod(uCells, uv, 3.5).rgb;
  vec3 glow = near * near * 0.24 + far * far * 0.12 + near * near * uFlare;

  outColor = vec4(glyph.rgb * ink + glow * (1.0 - ink * 0.5), 1.0);
}

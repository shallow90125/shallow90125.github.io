#version 300 es
precision highp float;
precision highp int;

const int GLYPHS = 92;
const float SHORE = 0.85;
const float TIDE = 0.09;
const float FADE = 0.3;
const float SWELL = 0.35;
const vec3 WHITE = vec3(1.0, 0.99, 0.95);
const vec3 LUMA = vec3(0.299, 0.587, 0.114);

uniform sampler2D uPhoto;
uniform vec2 uCell;
uniform vec2 uView;
uniform float uTime;
uniform float uReveal;
uniform float uMotion;
uniform vec3 uShapes[GLYPHS * 2];

out vec4 outCell;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

vec3 photoAt(vec2 p, float lod) {
  vec3 color = textureLod(uPhoto, p, lod).rgb;
  vec3 soft = textureLod(uPhoto, p, lod + 3.0).rgb;
  return max(color + (color - soft) * 0.75, color * 0.35);
}

float shoreAt(vec2 p) {
  float slow = sin(dot(p, vec2(7.0, 4.0)) - uTime * 0.45);
  float cross = sin(dot(p, vec2(-5.0, 9.0)) - uTime * 0.31);
  return SHORE + TIDE * (slow + cross) * 0.5;
}

void main() {
  vec2 cell = floor(gl_FragCoord.xy);
  float side = max(uView.x, uView.y);
  vec2 origin = 0.5 - 0.5 * uView / side;
  vec2 p = origin + (cell + 0.5) * uCell / side;

  vec2 spread = uCell / side;
  float lod = log2(max(float(textureSize(uPhoto, 0).x) * spread.x * 0.5, 1.0));

  float samples[6];
  vec3 color = vec3(0.0);
  float peak = 0.0;
  for (int i = 0; i < 6; i++) {
    vec2 offset = vec2(float(i % 2) - 0.5, float(i / 2) - 1.0) * vec2(0.5, 0.3333) * spread;
    vec3 part = photoAt(p + offset, lod);
    samples[i] = dot(part, LUMA);
    peak = max(peak, samples[i]);
    color += part / 6.0;
  }

  float light = dot(color, LUMA);

  float grain = hash(cell + 3.7);
  float halo = dot(textureLod(uPhoto, p, lod + 3.0).rgb, LUMA);
  float glare = clamp(mix(light, halo, 0.5) * 1.25, 0.0, 1.0);
  float scatter = grain * 0.1 + (1.0 - distance(p, vec2(0.45, 0.5))) * 0.12;
  float order = glare * 0.62 + scatter;
  float flood = 1.0 - smoothstep(order, order + FADE, uReveal);
  float ember = 1.0 - smoothstep(0.62 + scatter, 0.62 + scatter + FADE, shoreAt(p));
  ember *= uMotion;
  float bleach = ember * smoothstep(0.5, 1.0, glare);
  float swing = 1.0 + SWELL * (ember * 2.0 - 1.0) * uMotion;
  float glow = max(flood, ember);

  float scramble = glow * (1.0 - glow) * 4.0;
  float pace = mix(3.0, 16.0, step(0.05, flood)) * step(0.05, scramble);
  float tick = floor(uTime * pace + grain * 10.0);

  vec3 top = vec3(samples[0], samples[1], samples[2]);
  vec3 bottom = vec3(samples[3], samples[4], samples[5]);
  float dither = 1.0 + (hash(cell * 1.3 + tick) - 0.5) * 0.5;
  float tone = pow(clamp(peak * 1.05, 0.0, 1.0), 1.15) * dither;
  float cover = max(flood, bleach);
  top = mix(pow(top / max(peak, 0.001), vec3(2.2)) * tone * swing, vec3(1.0), cover);
  bottom = mix(pow(bottom / max(peak, 0.001), vec3(2.2)) * tone * swing, vec3(1.0), cover);

  int best = 0;
  float nearest = 1e9;
  for (int i = 0; i < GLYPHS; i++) {
    vec3 upper = top - uShapes[i * 2];
    vec3 lower = bottom - uShapes[i * 2 + 1];
    float gap = dot(upper, upper) + dot(lower, lower);
    gap += hash(vec2(float(i) * 1.7 + tick * 3.1, cell.x + cell.y * 211.0)) * tone * (0.3 + 0.5 * scramble);
    if (gap < nearest) {
      nearest = gap;
      best = i;
    }
  }

  float brightest = max(color.r, max(color.g, color.b));
  vec3 ink = color * 1.12 / pow(max(brightest, 0.05), 0.42);
  ink = mix(vec3(dot(ink, LUMA)), ink, 1.45);
  ink *= min(swing, max(1.0 / max(ink.r, max(ink.g, ink.b)), 1.0));
  ink = mix(ink, WHITE, cover);

  outCell = vec4(clamp(ink, 0.0, 1.0), float(best) / 255.0);
}

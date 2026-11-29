#version 300 es
// Baked once at start-up into two tileable 512² textures, so the sky shader
// can read clouds and waves with a single fetch instead of rebuilding fractal
// noise for every pixel of every frame.
//
// uMode 0, clouds:  R ragged fractal (cloud fields)  G cells (the puffs inside them)
//                   B combed fibres (cirrus)        A broad, slow variation
// uMode 1, water:   RG wave slope (0.5 = flat)      B wave height
//                   A sharp facets for sun glitter
precision highp float;

uniform int uMode;
uniform float uSize;
out vec4 fragColor;

uint pcg(uint v) {
  uint s = v * 747796405u + 2891336453u;
  uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
  return (w >> 22u) ^ w;
}

uint cell(ivec2 p, ivec2 per, uint seed) {
  ivec2 q = ((p % per) + per) % per;
  return pcg(uint(q.x) + pcg(uint(q.y) + pcg(seed)));
}

float rnd(uint h) {
  return float(h & 0xffffffu) / 16777216.0;
}

vec2 gradient(ivec2 p, ivec2 per, uint seed) {
  float a = rnd(cell(p, per, seed)) * 6.2831853;
  return vec2(cos(a), sin(a));
}

// Tileable gradient noise, roughly -1..1.
float gnoise(vec2 x, ivec2 per, uint seed) {
  ivec2 i = ivec2(floor(x));
  vec2 f = fract(x);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(gradient(i, per, seed), f);
  float b = dot(gradient(i + ivec2(1, 0), per, seed), f - vec2(1.0, 0.0));
  float c = dot(gradient(i + ivec2(0, 1), per, seed), f - vec2(0.0, 1.0));
  float d = dot(gradient(i + ivec2(1, 1), per, seed), f - vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y) * 1.4142;
}

// Tileable cellular noise: 1 at a cell's heart, 0 where cells meet.
float cells(vec2 x, ivec2 per, uint seed) {
  ivec2 i = ivec2(floor(x));
  vec2 f = fract(x);
  float best = 9.0;
  for (int oy = -1; oy <= 1; oy++) {
    for (int ox = -1; ox <= 1; ox++) {
      ivec2 o = ivec2(ox, oy);
      uint h = cell(i + o, per, seed);
      vec2 pt = vec2(o) + vec2(rnd(h), rnd(pcg(h))) - f;
      best = min(best, dot(pt, pt));
    }
  }
  return 1.0 - min(sqrt(best), 1.0);
}

float fbm(vec2 uv, ivec2 per, int octaves, float gain, uint seed) {
  float v = 0.0;
  float a = 0.5;
  float norm = 0.0;
  vec2 x = uv * vec2(per);
  for (int o = 0; o < octaves; o++) {
    v += a * gnoise(x, per, seed + uint(o));
    norm += a;
    a *= gain;
    x *= 2.0;
    per *= 2;
  }
  return v / norm;
}

float cellFbm(vec2 uv, int per, uint seed) {
  return cells(uv * float(per), ivec2(per), seed) * 0.625 +
    cells(uv * float(per * 2), ivec2(per * 2), seed + 1u) * 0.25 +
    cells(uv * float(per * 4), ivec2(per * 4), seed + 2u) * 0.125;
}

float waveHeight(vec2 uv) {
  // Wind-driven chop: broad swell plus sharper crests riding on it.
  float swell = fbm(uv, ivec2(3, 5), 3, 0.5, 40u);
  float chop = 1.0 - abs(fbm(uv + swell * 0.04, ivec2(7, 9), 5, 0.56, 50u));
  return swell * 0.6 + chop * chop * 0.5;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  if (uMode == 0) {
    float ragged = clamp(fbm(uv, ivec2(4), 6, 0.56, 1u) * 0.62 + 0.5, 0.0, 1.0);
    vec2 warp = vec2(fbm(uv, ivec2(5), 3, 0.5, 5u), fbm(uv, ivec2(5), 3, 0.5, 7u)) * 0.03;
    float puffs = cellFbm(uv + warp, 9, 17u);
    vec2 comb = uv + vec2(0.0, fbm(uv, ivec2(3), 3, 0.5, 23u) * 0.05);
    float fibre = fbm(comb, ivec2(2, 13), 5, 0.62, 29u) * 0.5 + 0.5;
    fibre *= 0.55 + 0.45 * (fbm(uv, ivec2(3, 4), 3, 0.5, 31u) * 0.5 + 0.5);
    float broad = fbm(uv, ivec2(3), 4, 0.5, 37u) * 0.5 + 0.5;
    fragColor = vec4(ragged, puffs, fibre, broad);
  } else {
    float e = 1.0 / uSize;
    float h = waveHeight(uv);
    float hx = waveHeight(uv + vec2(e, 0.0)) - waveHeight(uv - vec2(e, 0.0));
    float hy = waveHeight(uv + vec2(0.0, e)) - waveHeight(uv - vec2(0.0, e));
    vec2 slope = vec2(hx, hy) / (2.0 * e) * 0.06;
    float facet = cells(uv * 96.0, ivec2(96), 61u);
    fragColor = vec4(clamp(slope * 0.5 + 0.5, 0.0, 1.0), h * 0.5 + 0.5, facet);
  }
}

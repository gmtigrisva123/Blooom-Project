#version 300 es
// The living sky behind every page of Blooom.
//
// Space conventions: `uv` is 0..1 across the canvas with y up. `q` is the
// same point in screen-height units (x scaled by the aspect ratio) so that
// circles stay round. Positions arrive from JS in uv; radii in screen heights.
// Colours arrive in linear light and are encoded to sRGB at the very end.
precision highp float;

uniform vec2 uRes;
uniform float uTime;

uniform vec3 uZenith;
uniform vec3 uMid;
uniform vec3 uHorizon;
uniform vec3 uGlow;
uniform float uStars;
uniform float uCloud;
uniform float uHorizonY;

uniform vec4 uSun;        // xy position, z radius, w disk visibility
uniform vec3 uSunColor;
uniform float uSunGlow;   // glow survives a little below the horizon (dawn)
uniform vec4 uMoon;       // xy position, z radius, w visibility
uniform float uMoonPhase; // 0 new, .25 first quarter, .5 full, .75 last quarter

uniform vec4 uOrb;        // xy position, z radius, w presence
uniform vec3 uOrbA;       // core
uniform vec3 uOrbB;       // rim
uniform float uOrbRings;

uniform vec3 uPointer;    // xy position, z presence
uniform float uHaze;      // fine-dust veil, 0..1
uniform float uVel;       // signed scroll speed, roughly -1..1

out vec4 fragColor;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 4; i++) {
    v += a * vnoise(p);
    p = m * p;
    a *= 0.5;
  }
  return v;
}

// Gradient plus the light the sun and moon throw into the air.
vec3 skyBase(vec2 uv, vec2 q, float aspect) {
  float span = max(1.0 - uHorizonY, 0.25);
  float h = clamp((uv.y - uHorizonY) / span, 0.0, 1.0);
  vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.42, h));
  col = mix(col, uZenith, smoothstep(0.3, 1.0, h));

  vec2 sq = vec2(uSun.x * aspect, uSun.y);
  float sd = length((q - sq) * vec2(0.75, 1.0));
  col += uGlow * (exp(-sd * 2.4) * 0.42 + exp(-sd * 12.0) * 0.3) * uSunGlow;

  vec2 mq = vec2(uMoon.x * aspect, uMoon.y);
  col += vec3(0.32, 0.4, 0.72) * exp(-length(q - mq) * 7.5) * 0.12 * uMoon.w;
  return col;
}

vec3 addClouds(vec3 col, vec2 uv, vec2 q, float aspect) {
  float h = uv.y - uHorizonY;
  float band = smoothstep(-0.01, 0.12, h) * (1.0 - smoothstep(0.5, 1.1, h));
  if (band * uCloud < 0.002) return col;
  vec2 cp = vec2(q.x * 0.85 + uTime * 0.008, uv.y * 4.4 - uTime * 0.0015);
  float warp = fbm(cp * 0.55 + vec2(0.0, uTime * 0.012));
  float n = fbm(cp + vec2(warp * 1.5, warp * 0.2));
  float c = smoothstep(0.47, 0.78, n) * band * uCloud;
  vec2 sq = vec2(uSun.x * aspect, uSun.y);
  float lit = clamp(exp(-length(q - sq) * 1.7) * uSunGlow, 0.0, 1.0);
  vec3 cc = mix(uMid * 1.12 + 0.015, uGlow * 1.05, lit * 0.85);
  cc = mix(cc, uZenith * 1.7 + 0.006, uStars * 0.8);
  return mix(col, cc, c * 0.7);
}

float starLayer(vec2 q, float scale, float density, float seed) {
  vec2 g = q * scale + seed;
  vec2 id = floor(g);
  vec2 f = fract(g);
  vec2 r = hash22(id + seed);
  if (r.x > density) return 0.0;
  vec2 pos = 0.25 + 0.5 * hash22(id + 19.19);
  vec2 dv = f - pos;
  dv.y /= 1.0 + abs(uVel) * 5.0; // stars stretch when the page flies by
  float d = length(dv);
  float tw = 0.62 + 0.38 * sin(uTime * (0.7 + r.y * 2.4) + r.x * 61.0);
  float size = 0.07 + 0.08 * r.y;
  return (1.0 - smoothstep(0.0, size, d)) * tw * (0.3 + 0.7 * r.y);
}

vec3 drawMoon(vec3 col, vec2 q, vec2 mq) {
  vec2 ml = (q - mq) / uMoon.z;
  float r2 = dot(ml, ml);
  if (r2 > 1.3 || uMoon.w < 0.001) return col;
  float r = sqrt(r2);
  float inside = 1.0 - smoothstep(0.96, 1.02, r);
  float z = sqrt(max(0.0, 1.0 - r2));
  float ang = uMoonPhase * 6.2831853;
  vec3 L = vec3(sin(ang), 0.0, -cos(ang));
  float lit = smoothstep(-0.05, 0.14, dot(vec3(ml, z), L));
  float maria = fbm(ml * 2.6 + 4.0) * 0.22;
  vec3 mc = vec3(0.92, 0.94, 1.0) * (lit * (1.0 - maria) * 1.15 + 0.035);
  return mix(col, mc, inside * uMoon.w);
}

vec3 drawOrb(vec3 col, vec2 q, float aspect) {
  vec2 oq = vec2(uOrb.x * aspect, uOrb.y);
  vec2 d = q - oq;
  float dist = length(d);
  if (dist > uOrb.z * 4.0 + 0.1) return col;
  float a = atan(d.y, d.x);
  vec2 dir = vec2(cos(a), sin(a));
  float wob = (vnoise(dir * 1.7 + vec2(uTime * 0.35, uTime * 0.25)) - 0.5) * 0.07;
  wob += sin(a * 3.0 + uTime * 0.6) * 0.012;
  float R = uOrb.z * (1.0 + wob);
  float sdf = dist - R;
  float inside = 1.0 - smoothstep(-0.003, 0.003, sdf);

  vec2 ld = d / max(R, 1e-4);
  float z = sqrt(max(0.0, 1.0 - dot(ld, ld)));
  vec3 n = normalize(vec3(ld, z + 1e-4));
  float fres = pow(1.0 - z, 2.4);
  float spec = pow(max(dot(n, normalize(vec3(-0.45, 0.6, 0.66))), 0.0), 22.0);
  float swirl = fbm(ld * 1.5 + vec2(uTime * 0.07, -uTime * 0.05));
  vec3 oc = mix(uOrbA, uOrbB, smoothstep(0.1, 1.15, length(ld) + (swirl - 0.5) * 0.6));
  vec3 irid = 0.5 + 0.5 * cos(6.2831853 * (fres * 0.9 + swirl * 0.5 + vec3(0.0, 0.33, 0.67)));
  oc = mix(oc, oc * (0.65 + 0.6 * irid), 0.3 + fres * 0.4);
  oc += uOrbB * fres * 0.55 + spec * 0.85;

  float outside = 1.0 - inside;
  float glow = exp(-max(sdf, 0.0) * 8.0) * 0.42 + exp(-max(sdf, 0.0) * 30.0) * 0.35;
  float rings = 0.5 + 0.5 * sin(sdf * 62.0 - uTime * 2.0);
  rings = pow(rings, 6.0) * exp(-max(sdf, 0.0) * 4.5) * smoothstep(0.0, 0.025, sdf);

  col = mix(col, oc, inside * uOrb.w);
  col += (uOrbB * glow + uOrbB * rings * 0.35 * uOrbRings) * outside * uOrb.w;
  return col;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float aspect = uRes.x / uRes.y;
  vec2 q = vec2(uv.x * aspect, uv.y);
  vec2 sq = vec2(uSun.x * aspect, uSun.y);
  vec2 mq = vec2(uMoon.x * aspect, uMoon.y);

  vec3 col;
  if (uv.y >= uHorizonY) {
    col = skyBase(uv, q, aspect);
    col = addClouds(col, uv, q, aspect);

    float h = uv.y - uHorizonY;
    float s = starLayer(q, 54.0, 0.16, 0.0) + 0.7 * starLayer(q, 118.0, 0.12, 7.3);
    col += vec3(0.86, 0.9, 1.0) * s * uStars * smoothstep(0.0, 0.3, h) * (1.0 - uHaze * 0.8);

    float sd = length(q - sq);
    float disk = 1.0 - smoothstep(uSun.z * 0.965, uSun.z * 1.035, sd);
    float core = 1.0 - smoothstep(0.0, uSun.z, sd);
    vec3 sunFace = mix(uSunColor * 1.35, vec3(1.7, 1.58, 1.4), core * core * 0.7);
    col = mix(col, sunFace, disk * uSun.w);
    float out_ = max(sd - uSun.z, 0.0);
    col += uSunColor * (exp(-out_ * 34.0) * 0.26 + exp(-out_ * 8.0) * 0.1) * uSun.w;

    col = drawMoon(col, q, mq);
  } else {
    // A calm sea: the sky mirrored through moving waves, plus the glitter
    // path of whichever light is up.
    float depth = uHorizonY - uv.y;
    float persp = clamp(depth / max(uHorizonY, 0.08), 0.0, 1.0);
    float z = 0.06 / (depth + 0.006);
    vec2 wpos = vec2((q.x - 0.5 * aspect) * z * 5.0, z * 2.6);
    float w1 = vnoise(wpos * vec2(1.0, 2.2) + vec2(0.0, uTime * 0.45));
    float w2 = vnoise(wpos * vec2(2.3, 4.6) - vec2(uTime * 0.18, uTime * 0.8));
    float wave = (w1 * 0.65 + w2 * 0.35 - 0.5) * smoothstep(0.0, 0.05, depth);

    vec2 ruv = vec2(uv.x + wave * 0.05 * persp, uHorizonY + depth * 0.9 + wave * 0.012);
    vec3 refl = skyBase(ruv, vec2(ruv.x * aspect, ruv.y), aspect);
    vec3 deep = uZenith * 0.5 + uMid * 0.06;
    col = mix(refl * 0.64, deep, 0.3 + 0.56 * persp);

    float glint = smoothstep(0.6, 0.95, vnoise(wpos * vec2(3.2, 9.0) + vec2(0.0, uTime * 1.3)));
    float path = exp(-abs(q.x - sq.x) / (0.012 + persp * 0.17) * 1.6);
    col += uSunColor * path * (0.16 + glint * 1.25) * uSun.w * (1.0 - persp * 0.3);
    float mpath = exp(-abs(q.x - mq.x) / (0.008 + persp * 0.09) * 1.6);
    col += vec3(0.72, 0.78, 1.0) * mpath * (0.05 + glint * 0.75) * uMoon.w;
  }

  col += uGlow * exp(-abs(uv.y - uHorizonY) * 150.0) * 0.16 * (0.35 + uSunGlow);
  col = drawOrb(col, q, aspect);

  vec2 pq = vec2(uPointer.x * aspect, uPointer.y);
  col += uGlow * exp(-length(q - pq) * 6.0) * 0.06 * uPointer.z;

  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
  vec3 dust = vec3(0.4, 0.34, 0.25) * (0.3 + lum * 1.25);
  col = mix(col, dust, uHaze * 0.62 * (1.0 - 0.35 * smoothstep(0.2, 1.0, uv.y)));

  vec2 vv = (uv - 0.5) * vec2(aspect * 0.7, 1.0);
  col *= 1.0 - 0.34 * dot(vv, vv);

  col = pow(max(col, 0.0), vec3(1.0 / 2.2));
  col += (hash12(gl_FragCoord.xy + fract(uTime * 13.7) * 197.0) - 0.5) * 0.028;
  fragColor = vec4(col, 1.0);
}

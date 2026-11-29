// The sky behind every page of Blooom, rendered the way a camera would see
// it: a pinhole camera over open water, light scattered through a spherical
// atmosphere, two cloud decks, a wind-roughened sea, and the lens in front
// of it all. The #version line and the STEPS / RAYS quality defines are
// prepended by sky.js.
//
// Units: kilometres for the atmosphere and clouds, metres for the sea.
// World axes: x right, y up, z into the screen. All light is linear and
// scene-referred until the tone map at the very end.
precision highp float;
precision highp sampler2D;

uniform vec2 uRes;
uniform float uTime;
uniform vec4 uCam;         // tan(half vertical fov), sin(pitch), cos(pitch), yaw
uniform vec3 uSunDir;
uniform vec3 uMoonDir;
uniform vec3 uSunE;        // irradiance above the atmosphere; zero once the sun is far below
uniform vec3 uMoonE;
uniform vec3 uSunGround;   // what is left of it at the camera
uniform vec3 uMoonGround;
uniform vec3 uAmbient;     // mean radiance of the sky dome
uniform vec3 uHazeL;       // airlight over the water: left edge, centre, right edge of the frame
uniform vec3 uHazeC;
uniform vec3 uHazeR;
uniform vec4 uMie;         // rgb extinction, a scattering, per km at sea level
uniform float uExposure;
uniform float uCloud;      // cloud cover, 0..1
uniform float uNight;      // 0 by day, 1 in full darkness
uniform vec3 uSunScreen;   // sun on screen (x in screen heights, y up) and how much of it is in frame
uniform vec4 uOrb;         // xy position, z radius, w presence
uniform vec3 uOrbA;
uniform vec3 uOrbB;
uniform float uOrbRings;
uniform sampler2D uCloudTex;
uniform sampler2D uWaterTex;

out vec4 fragColor;

const float PI = 3.14159265;
const float RG = 6360.0;                                  // sea level
const float RT = 6460.0;                                  // top of the atmosphere
const float HR = 8.0;                                     // Rayleigh scale height
const float HM = 1.2;                                     // aerosol scale height
const vec3 BR = vec3(5.802e-3, 13.558e-3, 33.1e-3);       // Rayleigh scattering
const vec3 BO = vec3(1.25e-3, 1.4e-3, 0.085e-3);          // ozone absorption (see atmosphere.js)
const vec3 MULTI = vec3(0.012, 0.022, 0.045);             // twice-scattered light, bluer than the first bounce
const float MULTI_LIFT = 16.0;
const float MIE_MULTI = 2.5;                              // haze keeps bouncing light around
const float RO = RG + 25.0;                               // heart of the ozone layer
const float CAM_R = RG + 0.02;
const float CAM_H = 9.0;                                  // metres above the water
const float ALTO_H = 4.6;                                 // altocumulus deck
const float CIRRUS_H = 10.5;
const float ALTO_TAU = 13.0;
const float CIRRUS_TAU = 0.55;
const float SUN_R = 0.0125;                               // angular radius drawn (rad)
const float MOON_R = 0.0165;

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

vec3 cameraRay(vec2 uv) {
  vec2 ndc = uv * 2.0 - 1.0;
  vec3 d = normalize(vec3(ndc.x * uRes.x / uRes.y * uCam.x, ndc.y * uCam.x, 1.0));
  d = vec3(d.x, d.y * uCam.z + d.z * uCam.y, d.z * uCam.z - d.y * uCam.y);
  float cy = cos(uCam.w);
  float sy = sin(uCam.w);
  return vec3(d.x * cy + d.z * sy, d.y, d.z * cy - d.x * sy);
}

// ---------------------------------------------------------------- air ----

// Chapman function: how much longer a slanted path through an exponential
// atmosphere is than the vertical one (after C. Schüler, GPU Pro 3).
float chapman(float x, float mu) {
  float c = sqrt(1.5707963 * x);
  return c / ((c - 1.0) * mu + 1.0);
}

// Density-weighted length (km) of the path from radius r out to space,
// toward a direction whose cosine to the zenith is mu. Paths that dip
// toward the ground grow dense fast, which is the Earth's shadow.
float slant(float r, float mu, float H) {
  float x = r / H;
  float rho = exp(-(r - RG) / H);
  if (mu >= 0.0) return H * rho * chapman(x, mu);
  float s = sqrt(max(1.0 - mu * mu, 0.0));
  float rho0 = exp(min((RG - r * s) / H, 12.0));
  return H * (2.0 * rho0 * chapman(x * s, 0.0) - rho * chapman(x, -mu));
}

// Ozone met on the way out to space, as a length of full-strength layer (km).
float ozonePath(float r, float mu) {
  float rp = r * sqrt(max(1.0 - mu * mu, 0.0));
  float q = rp / RO;
  float above = smoothstep(17.5, 32.5, r - RG);
  float crossings = mu >= 0.0 ? 1.0 - above : 1.0 + above;
  return 15.0 * inversesqrt(max(1.0 - q * q, 0.0012)) * crossings *
    (1.0 - smoothstep(RO, RO + 12.0, rp));
}

// Fraction of a light above the atmosphere that reaches a point.
vec3 lightAt(float r, float mu) {
  return exp(-(BR * slant(r, mu, HR) + uMie.rgb * slant(r, mu, HM) + BO * ozonePath(r, mu)));
}

// The same well above the haze layer, where aerosols no longer count.
vec3 lightAloft(float r, float mu) {
  return exp(-(BR * slant(r, mu, HR) + BO * ozonePath(r, mu)));
}

float phaseMie(float c) {
  const float g = 0.8;
  const float g2 = g * g;
  return 0.1193662 * (1.0 - g2) * (1.0 + c * c) / ((2.0 + g2) * pow(1.0 + g2 - 2.0 * g * c, 1.5));
}

// Single scattering along a view ray that leaves the camera upward, plus a
// soft isotropic term standing in for the light that scatters more than
// once. The integral is split at `tSplit` so clouds can be slotted into the
// air at their true distance: `front` is the haze before them, `back` what
// lies behind, `trFront` and `tr` the transmittance to the split and to space.
void atmosphere(vec3 rd, float tSplit, out vec3 front, out vec3 back, out vec3 trFront, out vec3 tr) {
  float mu0 = rd.y;
  float tMax = -CAM_R * mu0 + sqrt(CAM_R * CAM_R * (mu0 * mu0 - 1.0) + RT * RT);
  float cosS = dot(rd, uSunDir);
  float cosM = dot(rd, uMoonDir);
  float prS = 0.0596831 * (1.0 + cosS * cosS);
  float prM = 0.0596831 * (1.0 + cosM * cosM);
  float pmS = phaseMie(cosS);
  float pmM = phaseMie(cosM);
  bool sunOn = uSunE.g > 0.0;
  bool moonOn = uMoonE.g > 0.0;

  vec3 od = vec3(0.0);
  vec3 odSplit = vec3(0.0);
  front = vec3(0.0);
  back = vec3(0.0);
  float inv = 1.0 / float(STEPS);
  for (int i = 0; i < STEPS; i++) {
    // Samples crowd toward the camera, where the air is thick.
    float s = (float(i) + 0.5) * inv;
    float t = tMax * s * s;
    float dt = tMax * 2.0 * s * inv;
    float r = sqrt(CAM_R * CAM_R + t * t + 2.0 * CAM_R * t * mu0);
    float h = r - RG;
    float dR = exp(-h / HR);
    float dM = exp(-h / HM);
    float dO = max(0.0, 1.0 - abs(h - 25.0) / 15.0);
    vec3 ext = BR * dR + uMie.rgb * dM + BO * dO;
    vec3 trMid = exp(-(od + ext * dt * 0.5));

    vec3 src = vec3(0.0);
    if (sunOn) {
      float muL = (CAM_R * uSunDir.y + t * cosS) / r;
      vec3 l = lightAt(r, muL);
      // Light that has scattered more than once still reaches air the sun
      // itself no longer touches: taken as the direct light a little higher up.
      vec3 multi = lightAloft(r + MULTI_LIFT, muL) * MULTI;
      src += uSunE * (BR * dR * (l * prS + multi) + uMie.a * dM * (l * pmS + multi * MIE_MULTI));
    }
    if (moonOn) {
      vec3 l = lightAt(r, (CAM_R * uMoonDir.y + t * cosM) / r);
      vec3 multi = l * MULTI;
      src += uMoonE * (BR * dR * (l * prM + multi) + uMie.a * dM * (l * pmM + multi * MIE_MULTI));
    }

    float w = clamp((tSplit - tMax * float(i * i) * inv * inv) / dt, 0.0, 1.0);
    vec3 dL = trMid * src * dt;
    front += dL * w;
    back += dL * (1.0 - w);
    odSplit += ext * dt * w;
    od += ext * dt;
  }
  trFront = exp(-odSplit);
  tr = exp(-od);
}

// ------------------------------------------------------------- clouds ----

float shellHit(float mu, float h) {
  float R = RG + h;
  return -CAM_R * mu + sqrt(max(CAM_R * CAM_R * (mu * mu - 1.0) + R * R, 0.0));
}

// Mip level for a deck seen at distance t, pixel footprint included, so far
// clouds blur into each other the way distance blurs them.
float deckLod(float t, float mu, float tilesPerKm) {
  float px = 2.0 * uCam.x / uRes.y;
  return max(0.0, log2(t * px * tilesPerKm * 512.0) - 0.5 * log2(max(mu, 0.04)) - 0.5);
}

// Altocumulus: ragged fields of cloud, broken inside into rows of small
// puffs, thinning to a veil at their edges.
float altoDensity(vec2 p, float lod) {
  vec2 w = p + vec2(uTime * 0.035, uTime * 0.012);
  float broad = textureLod(uCloudTex, w / 190.0 + 0.31, 0.0).a;
  float field = textureLod(uCloudTex, w / 67.0, lod).r;
  float puffs = textureLod(uCloudTex, vec2(w.x * 0.94 - w.y * 0.34, w.y * 0.94 + w.x * 0.34) / 21.0, lod + 1.6).g;
  float cover = uCloud * (0.35 + 1.1 * smoothstep(0.32, 0.7, broad));
  float body = smoothstep(0.78 - cover * 0.5, 1.0 - cover * 0.42, field * 0.82 + broad * 0.18);
  float cells = smoothstep(0.18, 0.62, puffs + body * 0.28);
  return body * mix(0.16, 1.0, cells);
}

// The same fields without their puffs: enough for shadows and shafts, at a
// third of the texture reads.
float altoCoarse(vec2 p, float lod) {
  vec2 w = p + vec2(uTime * 0.035, uTime * 0.012);
  float broad = textureLod(uCloudTex, w / 190.0 + 0.31, 0.0).a;
  float field = textureLod(uCloudTex, w / 67.0, lod).r;
  float cover = uCloud * (0.35 + 1.1 * smoothstep(0.32, 0.7, broad));
  return smoothstep(0.78 - cover * 0.5, 1.0 - cover * 0.42, field * 0.82 + broad * 0.18) * 0.72;
}

float cirrusDensity(vec2 p, float lod) {
  vec2 w = p + vec2(uTime * 0.06, uTime * 0.01);
  float broad = textureLod(uCloudTex, w.yx / 260.0 + 0.7, 0.0).a;
  float fibre = textureLod(uCloudTex, vec2(w.x * 0.82 + w.y * 0.57, w.y * 0.82 - w.x * 0.57) / 150.0, lod).b;
  float fine = textureLod(uCloudTex, vec2(w.x * 0.82 + w.y * 0.57, w.y * 0.82 - w.x * 0.57) / 47.0, lod + 1.0).b;
  float cover = (0.35 + 0.65 * uCloud) * smoothstep(0.34, 0.7, broad);
  return smoothstep(0.52, 0.95, fibre * 0.75 + fine * 0.25 + cover * 0.36) * cover;
}

float hg(float c, float g) {
  float g2 = g * g;
  return (1.0 - g2) / (12.566371 * pow(1.0 + g2 - 2.0 * g * c, 1.5));
}

// Light leaving a thin cloud deck toward a viewer underneath it: the bright
// forward-scattered rim, the diffuse glow that soaks through from above, and,
// once the sun has dropped below the deck's own horizon, its lit underside.
vec3 cloudLight(float tau, float shade, float muS, float muV, float cosT, vec3 irr) {
  float a = abs(muS) + 0.04;
  float path = tau / a;
  float direct = exp(-path);
  float total = 1.0 / (1.0 + 0.1125 * path);
  float through = max(total - direct, 0.0);
  float bounce = 1.0 - total;
  float diffuse = mix(bounce, through, smoothstep(-0.06, 0.06, muS)) * a / PI;
  float lobe = mix(hg(cosT, 0.82), hg(cosT, -0.25), 0.3);
  float single = (1.0 - exp(-tau / muV)) * exp(-0.42 * tau);
  return irr * (lobe * single * 1.6 + diffuse) * exp(-shade);
}

// Both decks for one ray. Returns premultiplied radiance in rgb, opacity in a.
vec4 clouds(vec3 rd, out float tHit) {
  float mu = max(rd.y, 0.012);
  tHit = shellHit(mu, ALTO_H);
  vec4 acc = vec4(0.0);
  if (uCloud < 0.004) return acc;
  bool sunOn = uSunE.g > 0.0;
  bool moonOn = uMoonE.g > 0.0;
  vec3 key = sunOn ? uSunDir : uMoonDir;

  // Cirrus first (it is the higher deck), altocumulus over it.
  for (int k = 0; k < 2; k++) {
    float h = k == 0 ? CIRRUS_H : ALTO_H;
    float t = shellHit(mu, h);
    vec3 pos = vec3(0.0, CAM_R, 0.0) + rd * t;
    vec3 up = pos / (RG + h);
    float muV = max(dot(up, rd), 0.05);
    float tau;
    float shade = 0.0;
    if (k == 0) {
      tau = cirrusDensity(pos.xz, deckLod(t, muV, 1.0 / 150.0)) * CIRRUS_TAU;
    } else {
      float lod = deckLod(t, muV, 1.0 / 67.0);
      tau = altoDensity(pos.xz, lod) * ALTO_TAU;
      // Neighbouring cloud between this point and the light dims it: the
      // difference between a flat sheet and one with lit and shaded flanks.
      vec2 toward = key.xz / max(abs(key.y), 0.12) * 0.35;
      shade = (altoCoarse(pos.xz + toward, lod + 1.0) * 0.6 +
        altoCoarse(pos.xz + toward * 2.4, lod + 2.0) * 0.4) * ALTO_TAU * 0.22;
    }
    if (tau < 0.002) continue;
    float alpha = 1.0 - exp(-tau / muV);
    // Far decks sink into the haze before they reach the horizon.
    alpha *= smoothstep(0.012, 0.09, rd.y);
    vec3 c = uAmbient * (0.55 + 0.45 * exp(-tau * 0.3));
    if (sunOn) {
      float muS = dot(up, uSunDir);
      c += cloudLight(tau, shade, muS, muV, dot(rd, uSunDir), uSunE * lightAt(RG + h, muS));
    }
    if (moonOn) {
      float muS = dot(up, uMoonDir);
      c += cloudLight(tau, shade, muS, muV, dot(rd, uMoonDir), uMoonE * lightAt(RG + h, muS)) * 0.6;
    }
    acc.rgb = acc.rgb * (1.0 - alpha) + c * alpha;
    acc.a = acc.a + alpha * (1.0 - acc.a);
  }
  return acc;
}

// How much of a light gets through the cloud decks along a direction.
float cloudGap(vec3 d) {
  if (uCloud < 0.004) return 1.0;
  float mu = max(d.y, 0.03);
  float tA = shellHit(mu, ALTO_H);
  float tC = shellHit(mu, CIRRUS_H);
  float tau = altoCoarse(d.xz * tA, 2.0) * ALTO_TAU * 1.3 + cirrusDensity(d.xz * tC, 2.0) * CIRRUS_TAU;
  return exp(-tau / max(d.y, 0.12));
}

// Crepuscular rays: walk from this pixel toward the sun and see how much of
// the way is under cloud. Shadowed air does not glow, which draws the shafts.
#if RAYS > 0
float shafts(vec3 rd, float jitter) {
  float lit = 0.0;
  float wsum = 0.0;
  for (int i = 0; i < RAYS; i++) {
    float k = (float(i) + jitter) / float(RAYS);
    vec3 d = normalize(mix(rd, uSunDir, k * 0.94));
    float t = shellHit(max(d.y, 0.03), ALTO_H);
    float w = 1.0 - 0.5 * k;
    lit += exp(-altoCoarse(d.xz * t, 2.5) * ALTO_TAU * 1.1) * w;
    wsum += w;
  }
  return lit / wsum;
}
#endif

// -------------------------------------------------------------- stars ----

vec3 starLayer(vec2 g, float density, float seed, float px) {
  vec2 id = floor(g);
  vec2 f = fract(g);
  vec2 r = hash22(id + seed);
  if (r.x > density) return vec3(0.0);
  vec2 pos = 0.2 + 0.6 * hash22(id + seed + 19.19);
  float d = length(f - pos);
  float mag = pow(r.y, 9.0);
  float twinkle = 0.78 + 0.22 * sin(uTime * (1.3 + r.y * 3.0) + r.x * 61.0);
  float size = px * (0.6 + 0.7 * mag);
  float core = exp(-d * d / (size * size));
  vec3 tint = mix(vec3(1.0, 0.82, 0.66), vec3(0.72, 0.84, 1.0), hash12(id + seed + 3.7));
  return tint * core * (0.05 + mag * 1.6) * twinkle;
}

vec3 stars(vec3 rd) {
  // Equal-area-ish chart of the dome: azimuth scaled by cos(elevation).
  float el = asin(clamp(rd.y, -1.0, 1.0));
  float az = atan(rd.x, rd.z);
  vec2 chart = vec2(az * max(cos(el), 0.35), el);
  float px = 2.0 * uCam.x / uRes.y;
  vec3 s = starLayer(chart * 56.0, 0.2, 0.0, px * 56.0) * 1.6;
  s += starLayer(chart * 130.0 + 7.3, 0.3, 11.0, px * 130.0) * 0.45;
  // The Milky Way: a dusty band tilted across the sky.
  float band = dot(rd, normalize(vec3(0.55, 0.42, -0.72)));
  float dust = textureLod(uCloudTex, chart * vec2(0.21, 0.5) + 0.13, 1.0).r;
  float lane = textureLod(uCloudTex, chart * vec2(0.55, 1.1) + 0.6, 1.0).g;
  float glow = exp(-band * band * 28.0) * (0.35 + 0.65 * dust) * (0.55 + 0.45 * lane);
  s += vec3(0.62, 0.7, 0.92) * glow * 0.075;
  return s * 1.3e-3;
}

// ---------------------------------------------------------------- sea ----

vec2 waveSlope(vec2 p, float lod, out float facet) {
  vec2 a = textureLod(uWaterTex, p / 61.0 + vec2(uTime * 0.011, uTime * 0.006), lod).rg - 0.5;
  vec2 b = textureLod(uWaterTex, p.yx / 23.0 + vec2(-uTime * 0.021, uTime * 0.017), lod + 1.4).rg - 0.5;
  vec2 c = textureLod(uWaterTex, p / 7.3 + vec2(uTime * 0.05, -uTime * 0.043), lod + 3.0).rg - 0.5;
  facet = textureLod(uWaterTex, p / 9.0 + vec2(uTime * 0.03, uTime * 0.02), lod + 3.0).a;
  return (a * 1.1 + b.yx * 0.8 + c * 0.6) * 0.62;
}

// Sun or moon glitter: Cox–Munk statistics of wave facets, each a tiny
// mirror, around whatever tilt the visible waves already have.
vec3 glitter(vec3 rd, vec3 L, vec3 irr, vec2 slope, float sigma2) {
  vec3 hv = normalize(L - rd);
  if (hv.y < 0.02) return vec3(0.0);
  vec2 hs = -hv.xz / hv.y - slope;
  float p = exp(-dot(hs, hs) / sigma2) / (PI * sigma2);
  float fres = 0.02 + 0.98 * pow(1.0 - max(dot(-rd, hv), 0.0), 5.0);
  float hy2 = hv.y * hv.y;
  return irr * fres * p / (4.0 * hy2 * hy2 * max(-rd.y, 0.035));
}

// ----------------------------------------------------- sun, moon, lens ----

vec3 sunDisk(vec3 rd, float px) {
  vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), uSunDir));
  vec3 up = cross(uSunDir, right);
  vec3 d = rd - uSunDir;
  // Refraction squashes the disc as it nears the horizon.
  float squash = mix(0.84, 1.0, smoothstep(0.0, 0.16, uSunDir.y));
  float r = length(vec2(dot(d, right), dot(d, up) / squash)) / SUN_R;
  float edge = px / SUN_R;
  float disk = 1.0 - smoothstep(1.0 - edge, 1.0 + edge, r);
  if (disk <= 0.0) return vec3(0.0);
  float m = sqrt(max(1.0 - r * r, 0.0));
  vec3 limb = 1.0 - vec3(0.42, 0.56, 0.72) * (1.0 - m);
  return uSunE * limb * disk / (PI * SUN_R * SUN_R);
}

// The moon as a lit sphere: its phase is whatever the sun's direction makes it.
vec4 moonDisk(vec3 rd, float px) {
  vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), uMoonDir));
  vec3 up = cross(uMoonDir, right);
  vec3 d = rd - uMoonDir;
  vec2 ml = vec2(dot(d, right), dot(d, up)) / MOON_R;
  float r2 = dot(ml, ml);
  if (r2 > 1.2) return vec4(0.0);
  float edge = px / MOON_R;
  float disk = 1.0 - smoothstep(1.0 - edge, 1.0 + edge, sqrt(r2));
  float z = sqrt(max(1.0 - r2, 0.0));
  vec3 n = right * ml.x + up * ml.y - uMoonDir * z;
  // Beside the setting sun the moon is a thin crescent; deep in the night
  // the sun is taken to be behind the viewer, and the disc fills out.
  vec3 from = normalize(mix(uSunDir, vec3(-0.5, -0.2, -0.84), uNight * 0.8));
  float lit = smoothstep(-0.04, 0.2, dot(n, from));
  float maria = textureLod(uCloudTex, ml * 0.11 + 0.37, 0.0).a;
  float rays = textureLod(uCloudTex, ml * 0.3 + 0.11, 0.0).g;
  float albedo = 0.66 + 0.34 * smoothstep(0.38, 0.62, maria) - 0.1 * rays;
  return vec4(vec3(0.96, 0.95, 0.91) * albedo * (lit * (0.82 + 0.18 * z) + 0.012), disk);
}

// What a real lens does with a light it cannot hold: a tight core, a wide
// veil, and the faint spikes of the aperture blades.
vec3 glare(vec3 rd, vec3 L, vec3 irr, float radius, vec2 fromLight, float blades, float hot) {
  float theta = acos(clamp(dot(rd, L), -1.0, 1.0)) / radius;
  float core = exp(-theta * theta * 0.28);
  float veil = 1.0 / (1.0 + theta * theta * 0.5);
  float wide = 1.0 / (1.0 + pow(theta * 0.11, 2.6));
  float ang = atan(fromLight.y, fromLight.x);
  float spikes = pow(abs(cos(ang * 7.0)), 50.0) * (0.6 + 0.4 * cos(ang * 3.0 + 1.0));
  spikes *= blades * exp(-theta * 0.11) / (1.0 + theta * 0.5);
  return irr * (core * hot + veil * 0.7 + wide * 0.022 + spikes * 0.16);
}

float blade(vec2 p, vec2 c, float r) {
  // A soft heptagon: the image of the aperture.
  vec2 d = p - c;
  float a = atan(d.y, d.x);
  float seg = 6.2831853 / 7.0;
  float k = cos(floor(0.5 + a / seg) * seg - a) * length(d);
  return 1.0 - smoothstep(r * 0.55, r, k);
}

// Internal reflections: ghosts strung along the line from the sun through
// the centre of the frame.
vec3 ghosts(vec2 q, vec2 centre) {
  vec2 s = uSunScreen.xy;
  vec2 axis = centre - s;
  vec3 g = vec3(0.0);
  g += vec3(0.9, 0.6, 0.35) * blade(q, s + axis * 0.55, 0.02) * 0.2;
  g += vec3(0.35, 0.7, 0.6) * blade(q, s + axis * 1.38, 0.05) * 0.07;
  g += vec3(0.5, 0.5, 0.9) * blade(q, s + axis * 1.74, 0.024) * 0.14;
  g += vec3(0.9, 0.75, 0.5) * blade(q, s + axis * 2.2, 0.09) * 0.04;
  return g;
}

// ---------------------------------------------------------------- orb ----

// The breathing orb of the Thở room sits in front of the scene like a
// glass object held up to the camera, so it is composited in display light.
vec3 drawOrb(vec3 col, vec2 q, float aspect) {
  if (uOrb.w < 0.002) return col;
  vec2 oq = vec2(uOrb.x * aspect, uOrb.y);
  vec2 d = q - oq;
  float dist = length(d);
  if (dist > uOrb.z * 4.0 + 0.1) return col;
  float a = atan(d.y, d.x);
  vec2 dir = vec2(cos(a), sin(a));
  float wob = (textureLod(uCloudTex, dir * 0.11 + vec2(uTime * 0.02, uTime * 0.015), 2.0).a - 0.5) * 0.09;
  wob += sin(a * 3.0 + uTime * 0.6) * 0.012;
  float R = uOrb.z * (1.0 + wob);
  float sdf = dist - R;
  float inside = 1.0 - smoothstep(-0.003, 0.003, sdf);

  vec2 ld = d / max(R, 1e-4);
  float z = sqrt(max(0.0, 1.0 - dot(ld, ld)));
  vec3 n = normalize(vec3(ld, z + 1e-4));
  float fres = pow(1.0 - z, 2.4);
  float spec = pow(max(dot(n, normalize(vec3(-0.45, 0.6, 0.66))), 0.0), 22.0);
  float swirl = textureLod(uCloudTex, ld * 0.16 + vec2(uTime * 0.008, -uTime * 0.006), 1.0).a;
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

// --------------------------------------------------------------- film ----

vec3 filmic(vec3 x) {
  // ACES fit (K. Narkowicz): a shoulder that lets the sun burn out the way
  // it does on film instead of clipping flat.
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

vec3 encode(vec3 c) {
  return mix(12.92 * c, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float aspect = uRes.x / uRes.y;
  vec2 q = vec2(uv.x * aspect, uv.y);
  float px = 2.0 * uCam.x / uRes.y;
  vec3 rd = cameraRay(uv);
  float jitter = hash12(gl_FragCoord.xy + 17.0);

  // How much of each light clears the clouds: one look per light, shared by
  // the water, the glare and the flares.
  float sunUp = smoothstep(-SUN_R * 1.2, SUN_R * 0.8, uSunDir.y);
  float gapSun = uSunGround.r > 1e-6 ? cloudGap(normalize(uSunDir + vec3(0.0, 0.03, 0.0))) : 1.0;
  float moonUp = smoothstep(-MOON_R, MOON_R, uMoonDir.y) * uNight;
  float gapMoon = moonUp > 0.001 ? cloudGap(normalize(uMoonDir + vec3(0.0, 0.03, 0.0))) : 1.0;

  bool sea = rd.y < 0.0;
  vec3 dir = rd;
  vec3 seaSpec = vec3(0.0);
  vec3 seaBody = vec3(0.0);
  float fresnel = 1.0;
  float fog = 0.0;

  if (sea) {
    float dist = CAM_H / max(-rd.y, 1e-4);
    vec2 pos = rd.xz * dist;
    float lod = max(0.0, log2(dist * px / 61.0 * 512.0) - 0.8 * log2(max(-rd.y, 0.02)) - 0.6);
    float facet;
    vec2 slope = waveSlope(pos, lod, facet);
    // Waves too small to resolve stop tilting the surface and instead
    // spread the reflection, so the total roughness stays the same.
    float resolved = exp2(-lod * 0.5);
    slope *= resolved;
    float sigma2 = mix(0.02, 0.0025, resolved) * (0.5 + facet);

    // Toward the horizon only the facets tilted at the viewer are seen, so
    // the mirror image comes from higher in the sky than a flat sea's would.
    vec2 away = normalize(rd.xz + 1e-5);
    vec2 lean = away * 0.12 * (1.0 - smoothstep(0.0, 0.3, -rd.y));
    vec3 n = normalize(vec3(-(slope.x + lean.x), 1.0, -(slope.y + lean.y)));
    dir = reflect(rd, n);
    dir.y = max(dir.y, 0.015);
    dir = normalize(dir);
    fresnel = 0.02 + 0.98 * pow(1.0 - max(dot(-rd, n), 0.0), 5.0);

    // Cloud shadows slide over the water with the decks that cast them.
    seaSpec = glitter(rd, uSunDir, uSunGround, slope, sigma2) * gapSun +
      glitter(rd, uMoonDir, uMoonGround, slope, sigma2) * gapMoon;
    vec3 down = uAmbient * PI + uSunGround * max(uSunDir.y, 0.0) * gapSun +
      uMoonGround * max(uMoonDir.y, 0.0) * gapMoon;
    seaBody = down * vec3(0.002, 0.007, 0.011);
    fog = 1.0 - exp(-min(dist, 11000.0) * 0.001 * (0.02 + uMie.g));
  }

  float tDeck;
  vec4 cl = clouds(dir, tDeck);
  vec3 front;
  vec3 back;
  vec3 trFront;
  vec3 tr;
  atmosphere(dir, tDeck, front, back, trFront, tr);

  // Shafts of shadow from the clouds, strongest in the glow around the sun.
#if RAYS > 0
  if (uCloud > 0.004 && uSunE.g > 0.0 && uSunDir.y > -0.05) {
    float near = pow(max(dot(dir, uSunDir), 0.0), 5.0) * 0.85 * smoothstep(-0.05, 0.04, uSunDir.y);
    // Away from the sun the shafts are too faint to be worth the walk.
    if (near > 0.01) {
      float cut = mix(1.0, 0.35 + 0.65 * shafts(dir, jitter), near);
      front *= cut;
      back *= cut;
    }
  }
#endif

  // Beyond the air: stars, the sun, and the moon in front of both.
  vec3 space = vec3(0.0);
  if (!sea) {
    if (uNight > 0.01) space += stars(rd) * uNight;
    space += sunDisk(rd, px);
    vec4 moon = moonDisk(rd, px);
    // The moon's face stays legible at any exposure, as it does to the eye.
    space = mix(space, moon.rgb * 1.5 / uExposure, moon.a);
  }
  vec3 col = front + (1.0 - cl.a) * (back + tr * space) + trFront * cl.rgb;

  if (sea) {
    col = col * fresnel + seaBody * (1.0 - fresnel) + seaSpec;
    float x = uv.x * 2.0 - 1.0;
    vec3 haze = mix(uHazeC, x < 0.0 ? uHazeL : uHazeR, abs(x));
    col = mix(col, haze, fog);
  }

  // The lens. Glare belongs to the light source, not to the scene, so it is
  // laid over sea and sky alike and only clouds in front of the sun dim it.
  vec3 sunSeen = uSunGround * sunUp * gapSun;
  if (sunSeen.r > 1e-5) {
    col += glare(rd, uSunDir, sunSeen, SUN_R, q - uSunScreen.xy, 1.0, 22.0);
    if (uSunScreen.z > 0.001) col += ghosts(q, vec2(0.5 * aspect, 0.5)) * sunSeen * uSunScreen.z * 0.22;
  }
  if (moonUp > 0.001) {
    vec3 moonSeen = vec3(0.8, 0.86, 1.0) * moonUp * 0.045 / uExposure * gapMoon;
    col += glare(rd, uMoonDir, moonSeen, MOON_R, vec2(1.0, 0.0), 0.0, 1.5);
  }

  // Exposure, natural vignetting, film response.
  vec2 vv = (uv - 0.5) * vec2(aspect, 1.0) * uCam.x * 2.0;
  float cos2 = 1.0 / (1.0 + dot(vv, vv));
  col *= uExposure * mix(1.0, cos2 * cos2, 0.4);
  col = filmic(col);

  col = drawOrb(col, q, aspect);

  col = encode(col);
  // Grain rides the mid-tones and is coarser at night, like a pushed film;
  // the last line is dither, so no gradient ever bands.
  float frame = floor(uTime * 14.0);
  float g1 = hash12(gl_FragCoord.xy + frame * 7.13);
  float g2 = hash12(gl_FragCoord.xy * 1.37 + frame * 3.71 + 40.0);
  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col += (g1 + g2 - 1.0) * mix(0.016, 0.034, uNight) * (1.0 - 0.6 * lum);
  col += (hash12(gl_FragCoord.xy + 91.7) - 0.5) / 255.0;
  fragColor = vec4(col, 1.0);
}

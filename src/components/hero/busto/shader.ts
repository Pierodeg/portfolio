// Numero di posizioni recenti del cursore che aprono i punti (effetto scia)
export const SCIA = 8;

export const bustoVertex = /* glsl */ `
#define SCIA ${SCIA}
uniform float uTime;
uniform float uAssemble;
uniform float uSize;
uniform float uGlint;
uniform float uShine;
uniform vec2 uHead;
uniform vec3 uLight;
uniform vec3 uRingCenter;
uniform float uRingRadius;
uniform vec3 uCamPos;
uniform vec4 uTrail[SCIA];
uniform float uDissolve;
uniform float uDrift;
uniform float uFine;
attribute float aRand;
attribute vec2 aShade;
attribute float aPart;
varying float vB;
varying float vA;
varying float vShine;
varying float vGlint;
varying float vLens;
varying float vScatter;
varying float vViola;

const float PI = 3.14159265;
const vec3 PIVOT = vec3(0.0, -1.0, 0.0);

mat3 rotY(float a) { float c = cos(a); float s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
mat3 rotX(float a) { float c = cos(a); float s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }

void main() {
  // Rotazione della testa: piena sopra le spalle, al 25% sul busto
  float head = smoothstep(-1.3, -0.6, position.y);
  mat3 R = rotY(uHead.x * (0.25 + 0.75 * head)) * rotX(uHead.y * head);
  vec3 home = R * (position - PIVOT) + PIVOT;
  vec3 n = normalize(R * normal);
  vec3 p = home + n * sin(uTime * 1.4 + aRand * 60.0) * 0.006;

  // Entrata: dall'anello del loader alla posizione finale, con un arco verso la camera
  float r2 = fract(sin(aRand * 91.7) * 43758.5453);
  float t = clamp((uAssemble - aRand * 0.45) / 0.55, 0.0, 1.0);
  float e = t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
  float ang = aRand * 2.0 * PI;
  vec3 start = uRingCenter + vec3(sin(ang), cos(ang), 0.0) * uRingRadius * (1.0 + (r2 - 0.5) * 0.06);
  vec3 pos = mix(start, p, e) + vec3(sin(aRand * 40.0 + uTime * 0.3), cos(aRand * 31.0), 0.9 + r2 * 1.4) * sin(e * PI) * 0.45;

  // Effetto A: i punti vicini ai raggi del cursore si allontanano e poi tornano
  vec3 off = vec3(0.0);
  float fsum = 0.0;
  for (int i = 0; i < SCIA; i++) {
    vec4 T = uTrail[i];
    if (T.w < 0.001) continue;
    vec3 v = pos - uCamPos;
    vec3 perp = v - T.xyz * dot(v, T.xyz);
    float d = length(perp);
    float f = (1.0 - smoothstep(0.0, 0.35, d)) * T.w;
    vec3 dir = perp / max(d, 1e-4);
    off += (dir + cross(T.xyz, dir) * (r2 - 0.5) * 1.2 - T.xyz * (0.3 + r2 * 0.6)) * f;
    fsum += f;
  }
  float scatter = min(fsum, 1.0) * e;
  // Spinta minore del raggio: i punti si diradano senza lasciare un buco vuoto
  if (fsum > 0.0) pos += off / fsum * scatter * (0.1 + r2 * 0.2);

  // Uscita allo scroll: i punti si allargano, scivolano in basso e ondeggiano (solo quelli già arrivati)
  float dd = uDissolve * uDrift * e;
  pos += vec3(
    pos.x * 0.55 * (0.4 + r2) * dd + sin(aRand * 6.2831 + uTime * 0.7) * 0.25 * dd,
    -(0.3 + r2 * 2.6) * dd * dd + cos(aRand * 10.0 + uTime * 0.9) * 0.12 * dd,
    (r2 - 0.5) * 1.5 * dd
  );

  // Luce
  vec3 toL = uLight - pos;
  float lit = max(dot(n, normalize(toL)), 0.0) / (1.0 + dot(toL, toL) * 0.32);
  float key = max(dot(n, normalize(vec3(-0.5, 0.6, 0.7))), 0.0);
  float facing = normalize(normalMatrix * n).z;
  float rim = pow(1.0 - abs(facing), 3.0);
  float b = 0.3 + key * 0.22 + lit * 1.5 + rim * 0.14;
  b *= mix(0.55, 1.0, smoothstep(-0.3, 0.25, facing));

  // Rilievo e parti sottili
  float ridge = aShade.x;
  b *= ridge > 0.0 ? 1.0 + ridge * 0.7 : 1.0 + ridge * 0.5;
  b += aShade.y * (0.26 + key * 0.3);

  // Visiera (3 montatura, 4 lente)
  float visor = step(2.5, aPart);
  float lens = step(3.5, aPart);
  b *= mix(1.0, 0.78, visor) * mix(1.0, 0.7, lens);
  b *= 0.7 + r2 * 0.5;

  float glint = step(1.5, aPart) * (1.0 - smoothstep(0.0, 0.09, abs(position.x - uGlint)));
  b += glint * 1.2;
  float band = home.y - home.x * 0.5 - uShine;
  float shine = exp(-band * band * 4.0);
  b += shine * 1.3;
  b += scatter * 0.35;
  // Una volta disperse le particelle sono rade: un po' più grandi e luminose per restare visibili
  b *= 1.0 + dd * 0.25;

  vB = b;
  // Le particelle svaniscono mentre l'hero esce e la fascia sfumata prende il suo posto
  vA = mix(0.75, 1.0, e) * (1.0 - uFine * 0.85);
  vShine = shine;
  vGlint = glint;
  vLens = lens;
  vScatter = scatter;
  vViola = step(r2, uDissolve * 0.7);

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * (0.45 + r2 * r2 * 1.3) * (1.0 + shine * 0.6) * (1.0 + dd * 0.7) / -mv.z;
  // Mentre si sciolgono, le particelle svaniscono scendendo nella fascia (la parte bassa del canvas)
  vA *= mix(1.0, smoothstep(-1.0, -0.2, gl_Position.y / gl_Position.w), dd);
}
`;

export const bustoFragment = /* glsl */ `
uniform vec3 uInk;
uniform vec3 uBlue;
uniform vec3 uCream;
varying float vB;
varying float vA;
varying float vShine;
varying float vGlint;
varying float vLens;
varying float vScatter;
varying float vViola;

void main() {
  float r = length(gl_PointCoord - 0.5);
  if (r > 0.5) discard;
  float a = exp(-16.0 * r * r) * vA;
  vec3 ink = mix(uInk, uCream, vShine * 0.6);
  ink = mix(ink, uBlue, vLens * 0.6);
  ink = mix(ink, uBlue, vGlint * 0.7);
  ink = mix(ink, uBlue, max(vScatter * 0.5, vViola * 0.8));
  gl_FragColor = vec4(ink * vB, a);
}
`;

export const luceVertex = /* glsl */ `
uniform vec3 uLight;
uniform float uOn;
uniform float uDpr;
void main() {
  vec4 mv = viewMatrix * vec4(uLight, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = 240.0 * uDpr * uOn / -mv.z;
}
`;

export const luceFragment = /* glsl */ `
uniform float uOn;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  if (r > 1.0) discard;
  float core = 1.0 - smoothstep(0.08, 0.14, r);
  float glow = exp(-4.0 * r) * 0.45 + exp(-12.0 * r) * 0.7;
  // Canvas trasparente: l'intensità va nell'alfa, così fuori dal bagliore non copre lo sfondo
  gl_FragColor = vec4(vec3(1.0), min((core + glow) * uOn, 1.0));
}
`;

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
uniform vec2 uFascia;
uniform vec4 uFoto;
uniform float uDimFoto;
uniform float uSpegni;
uniform float uFlusso;
uniform vec2 uAltezze;
uniform vec2 uSchermo;
uniform float uSceso;
uniform vec2 uStacco;
uniform vec2 uArrivo;
uniform float uFermoHero;
uniform float uFlusso2;
uniform vec2 uStacco2;
uniform vec2 uArrivo2;
uniform float uFermoFoto;
uniform vec4 uCosa;
uniform float uDimCosa;
uniform float uSpegni2;
uniform float uDpr;
attribute float aRand;
attribute vec2 aShade;
attribute float aPart;
attribute vec2 aPosto;
attribute vec3 aColore;
attribute vec2 aCosa;
attribute vec3 aColoreCosa;
varying float vB;
varying float vA;
varying float vShine;
varying float vGlint;
varying float vLens;
varying float vScatter;
varying float vViola;
varying vec3 vColore;
varying float vMorph;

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
  // Mentre si sciolgono, le particelle svaniscono scendendo nella fascia (la parte bassa di schermo + fascia)
  vA *= mix(1.0, smoothstep(-1.0, -0.2, gl_Position.y / gl_Position.w * uFascia.x + uFascia.y), dd);

  vColore = aColore;
  vMorph = 0.0;
  // Scendendo, con la foto pronta (misure in px, y verso il basso): una linea di luce sale sul busto dalle spalle
  // ai capelli; ogni punto che tocca si accende, salta e scende verso la foto, prima dritto e poi con l'onda.
  // Chi si stacca per primo arriva per primo: la foto si compone dalla testa ai piedi. In cima non entra qui
  if (uFlusso > 0.5 && uSceso > uStacco.x - 20.0) {
    float r3 = fract(sin(aRand * 47.3) * 24634.6345);
    float r4 = fract(sin(aRand * 13.1) * 35412.2187);
    vec2 S = uSchermo;
    float basso = clamp((uAltezze.x - position.y) / (uAltezze.x - uAltezze.y), 0.0, 1.0);
    float stacco = uStacco.x + uStacco.y * ((1.0 - basso) * 0.985 + 0.015 * r3);
    float dopo = 0.04 * uStacco.y;
    float libero = stacco + dopo;
    // Scansione: si accende appena prima del passaggio della linea, poi salta e si spegne
    float q = clamp((uSceso - stacco) / dopo, 0.0, 1.0);
    float lampo = uSceso < stacco ? smoothstep(stacco - 0.012 * uStacco.y, stacco, uSceso) : 1.0 - q;
    vec2 da = gl_Position.xy / gl_Position.w;
    float z = gl_Position.z / gl_Position.w;
    // Misure rispetto all'hero: il busto ci resta fermo anche quando l'hero sale con la pagina, la foto sta sotto
    float salito = max(uSceso - uFermoHero, 0.0);
    vec2 qui = vec2((da.x + 1.0) * 0.5 * S.x, (1.0 - da.y) * 0.5 * S.y + salito);
    qui += vec2((r2 - 0.5) * 24.0 * q, -18.0 * sin(PI * q));
    vec2 a = vec2((uFoto.x + aPosto.x * uFoto.z + 1.0) * 0.5 * S.x, (1.0 - uFoto.y + aPosto.y * uFoto.w) * 0.5 * S.y + salito);
    // Dal punto in cui si stacca scende fino al suo posto nella foto, che raggiunge al suo turno (dalla testa ai piedi):
    // cade sempre più veloce (così il busto si allunga in una colonna), poi piega verso la foto con l'onda
    float arrivo = uArrivo.x + uArrivo.y * (aPosto.y * 0.95 + 0.05 * r4);
    float k = clamp((uSceso - libero) / max(arrivo - libero, 1.0), 0.0, 1.0);
    float kx = smoothstep(0.55, 1.0, k);
    vec2 punto = vec2(mix(qui.x, a.x, kx), mix(qui.y, a.y, k * k * (2.0 - k)));
    vec2 tratto = a - qui;
    punto += normalize(vec2(-tratto.y, tratto.x) + 1e-5) * 44.0 * sin(kx * PI) * sin(kx * PI * 3.0 + r2 * 0.8);
    punto.y -= salito;
    float km = smoothstep(0.75, 1.0, k);
    gl_Position = vec4(punto.x / S.x * 2.0 - 1.0, 1.0 - punto.y / S.y * 2.0, mix(z, 0.0, km), 1.0);
    gl_PointSize = mix(gl_PointSize * (1.0 + lampo * 1.2), uDimFoto, km);
    vB += lampo * 1.6;
    vShine = max(vShine, lampo);
    if (uSceso > stacco) vViola = max(vViola, step(r2, 0.3));
    // All'arrivo meno pieni: i punti si sommano e le zone chiare brucerebbero
    vA = mix(vA, 0.75, km);
    vMorph = km;
  }

  // Secondo tratto, uguale al primo: la linea sale sulla foto dalle spalle ai capelli e i punti scendono
  // sull'animazione di Cosa faccio, che si compone dall'alto in basso. Prima del passaggio stanno sotto la foto vera
  float vivo = 0.0;
  if (uFlusso2 > 0.5 && uSceso > uStacco2.x - 20.0) {
    float r3 = fract(sin(aRand * 47.3) * 24634.6345);
    float r4 = fract(sin(aRand * 13.1) * 35412.2187);
    vec2 S = uSchermo;
    float stacco = uStacco2.x + uStacco2.y * ((1.0 - aPosto.y) * 0.985 + 0.015 * r3);
    float dopo = 0.04 * uStacco2.y;
    float libero = stacco + dopo;
    float q = clamp((uSceso - stacco) / dopo, 0.0, 1.0);
    float lampo = uSceso < stacco ? smoothstep(stacco - 0.012 * uStacco2.y, stacco, uSceso) : 1.0 - q;
    vivo = smoothstep(stacco - 0.012 * uStacco2.y, stacco, uSceso);
    // Misure rispetto a Chi sono: la foto ci resta ferma anche quando la sezione sale, Cosa faccio sta sotto
    float salito = max(uSceso - uFermoFoto, 0.0);
    vec2 qui = vec2((uFoto.x + aPosto.x * uFoto.z + 1.0) * 0.5 * S.x, (1.0 - uFoto.y + aPosto.y * uFoto.w) * 0.5 * S.y + salito);
    qui += vec2((r2 - 0.5) * 24.0 * q, -18.0 * sin(PI * q));
    vec2 a = vec2((uCosa.x + aCosa.x * uCosa.z + 1.0) * 0.5 * S.x, (1.0 - uCosa.y + aCosa.y * uCosa.w) * 0.5 * S.y + salito);
    float arrivo = uArrivo2.x + uArrivo2.y * (aCosa.y * 0.95 + 0.05 * r4);
    float k = clamp((uSceso - libero) / max(arrivo - libero, 1.0), 0.0, 1.0);
    float kx = smoothstep(0.55, 1.0, k);
    vec2 punto = vec2(mix(qui.x, a.x, kx), mix(qui.y, a.y, k * k * (2.0 - k)));
    vec2 tratto = a - qui;
    punto += normalize(vec2(-tratto.y, tratto.x) + 1e-5) * 44.0 * sin(kx * PI) * sin(kx * PI * 3.0 + r2 * 0.8);
    punto.y -= salito;
    float km = smoothstep(0.75, 1.0, k);
    gl_Position = vec4(punto.x / S.x * 2.0 - 1.0, 1.0 - punto.y / S.y * 2.0, 0.0, 1.0);
    gl_PointSize = mix(uDimFoto, uDimCosa, km) * (1.0 + lampo * 1.2);
    // Partono con il colore della foto e prendono quello dell'animazione; la linea li accende di bianco
    vColore = mix(mix(aColore, aColoreCosa, km), vec3(1.0), lampo * 0.6);
    vMorph = 1.0;
    // Atterrato, il punto si scioglie nell'animazione vera che si scopre dietro di lui
    vA = 0.75 * (1.0 - smoothstep(0.0, 0.08 * uArrivo2.y, uSceso - arrivo));
  }
  vA *= (1.0 - uSpegni * (1.0 - vivo)) * (1.0 - uSpegni2);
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
varying vec3 vColore;
varying float vMorph;

void main() {
  float r = length(gl_PointCoord - 0.5);
  if (r > 0.5) discard;
  float a = exp(-16.0 * r * r) * vA;
  vec3 ink = mix(uInk, uCream, vShine * 0.6);
  ink = mix(ink, uBlue, vLens * 0.6);
  ink = mix(ink, uBlue, vGlint * 0.7);
  ink = mix(ink, uBlue, max(vScatter * 0.5, vViola * 0.8));
  gl_FragColor = vec4(mix(ink * vB, vColore, vMorph), a);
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

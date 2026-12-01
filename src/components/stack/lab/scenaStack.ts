import * as THREE from "three";
import { disegnaPoster, type Strumento } from "./poster";

type Elementi = {
  track: HTMLElement;
  stage: HTMLElement;
  canvas: HTMLCanvasElement;
  etichette: HTMLElement;
  titolo: HTMLElement;
  regola: HTMLElement;
  tacca: HTMLElement;
};
type Opzioni = { onApri: (indice: number) => void };

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// Colori di fondo selezionabili (il primo è il nero dell'hero)
const PALETTE = [
  [0.043, 0.043, 0.063],
  [0.085, 0.05, 0.06],
  [0.059, 0.055, 0.078],
  [0.08, 0.075, 0.05],
  [0.05, 0.06, 0.09],
];
const VISIBILE = 0.62;
const LETTERE = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

const VERT_CARD = /* glsl */ `
uniform float uX, uS, uGrid, uMob, uCardW;
uniform vec2 uRes;
uniform vec4 uGR;
varying vec2 vUv;
void main(){
  vUv = uv;
  float W = uRes.x, H = uRes.y;
  // Sul telefono le card stanno un po' più in basso: sopra c'è la riga che spiega la sezione
  float topB = mix(.217, .29, uMob);
  float botB = mix(.659, .63, uMob);
  float dxn = abs(uX + position.x * uCardW);
  float topY = H * (topB - .03 * smoothstep(.30, .45, dxn));
  float botY = H * (botB - .135 * smoothstep(.12, .39, abs(uX)));
  float c = (topY + botY) * .5;
  float hh = (botY - topY) * .5 * uS;
  float sx = uX * W + position.x * uCardW * W * uS;
  float sy = c - position.y * 2. * hh;
  sx = mix(sx, uGR.x + position.x * uGR.z, uGrid);
  sy = mix(sy, uGR.y - position.y * uGR.w, uGrid);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(sx, H * .5 - sy, 0., 1.);
}`;

const FRAG_CARD = /* glsl */ `
uniform sampler2D uTex;
uniform float uReady, uRev, uSeed, uHover, uAlpha;
uniform vec2 uSize;
varying vec2 vUv;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 copri(vec2 uv){
  float ca = uSize.x / uSize.y;
  if (ca > .68) uv.y = (uv.y - .5) * (.68 / ca) + .5;
  else uv.x = (uv.x - .5) * (ca / .68) + .5;
  return uv;
}
void main(){
  vec2 p = (vUv - .5) * uSize;
  float r = .048 * uSize.x;
  vec2 q = abs(p) - (uSize * .5 - r);
  float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
  float a = (1. - smoothstep(-.8, .8, d)) * uAlpha;
  if (a <= 0.) discard;
  vec3 col = mix(vec3(.05), texture2D(uTex, copri(vUv)).rgb, uReady);
  vec2 cella = floor(vUv * vec2(5., 7.));
  float h = hash(cella + uSeed) * .92 + .04;
  // Allungato di .12 cosi a rivelazione finita non resta nessuna cella pixelata
  float rv = uRev * 1.12;
  if (h > rv) col = vec3(.043, .043, .058);
  else if (h > rv - .12) {
    vec3 pix = texture2D(uTex, copri((cella + .5) / vec2(5., 7.))).rgb * .8;
    col = mix(col, mix(vec3(.05), pix, uReady), .85);
  }
  col *= 1. + .08 * uHover;
  gl_FragColor = vec4(col, a);
}`;

const VERT_PIENO = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

const FRAG_FONDO = /* glsl */ `
uniform vec3 uBase;
uniform float uTime;
varying vec2 vUv;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  float rd = clamp(length(vUv - .5) * 1.4, 0., 1.);
  vec3 col = uBase * (1. + .25 * (1. - rd));
  col += (hash(gl_FragCoord.xy + fract(uTime) * 100.) - .5) * .012;
  gl_FragColor = vec4(col, 1.);
}`;

// Lastra di vetro: bordi che rifrangono e scompongono in RGB, con luci che girano sul perimetro
const FRAG_VETRO = /* glsl */ `
uniform sampler2D uScene;
uniform vec2 uRes;
uniform float uTime, uBanda;
varying vec2 vUv;
float sdf(vec2 px){
  vec2 p = px - uRes * .5;
  float r = .22 * min(uRes.x, uRes.y);
  vec2 q = abs(p) - (uRes * .5 - r);
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
}
vec3 prendi(vec2 px, vec2 off, vec2 tg){
  vec3 c = vec3(0.);
  for (int i = -2; i <= 2; i++) {
    vec2 o = tg * float(i);
    c.r += texture2D(uScene, clamp((px - off * 1.06 + o) / uRes, 0., 1.)).r;
    c.g += texture2D(uScene, clamp((px - off + o) / uRes, 0., 1.)).g;
    c.b += texture2D(uScene, clamp((px - off * .94 + o) / uRes, 0., 1.)).b;
  }
  return c / 5.;
}
vec3 lastra(vec2 px){
  float m = min(uRes.x, uRes.y);
  float d = -sdf(px);
  float rim = .17 * m * (1. + .3 * smoothstep(.25, 0., px.y / uRes.y));
  float t = clamp(1. - d / rim, 0., 1.);
  vec2 e = vec2(1., 0.);
  vec2 n = normalize(vec2(sdf(px + e.xy) - sdf(px - e.xy), sdf(px + e.yx) - sdf(px - e.yx)) + 1e-6);
  vec2 off = n * t * t * rim * .46;
  vec2 tg = vec2(-n.y, n.x) * t * t * t * .003 * m;
  vec3 col = prendi(px, off, tg);

  float ang = atan((px.y - uRes.y * .5) / uRes.y, (px.x - uRes.x * .5) / uRes.x);
  float T = uTime;
  float lr = .5 + .5 * (.62 * sin(2. * ang + .55 * T) + .38 * sin(3. * ang - .41 * T + 1.7));
  float lg = .5 + .5 * (.62 * sin(2. * ang - .47 * T + 2.3) + .38 * sin(ang - .33 * T + 4.1));
  float lb = .5 + .5 * (.62 * sin(ang + .38 * T + 4.6) + .38 * sin(3. * ang + .52 * T + .9));
  vec3 L = vec3(smoothstep(.32, .9, lr), smoothstep(.32, .9, lg), smoothstep(.32, .9, lb));
  L.g *= 1. - .65 * L.r;
  float xE = min(px.x, uRes.x - px.x);
  float lato = pow(1. - clamp(xE / (.12 * uRes.x), 0., 1.), 1.7);
  // Sopra e sotto la luce cala senza spigolo sul bordo, cosi continua liscia nelle fasce esterne
  float kv = clamp(min(px.y / (.19 * uRes.y), (uRes.y - px.y) / (.12 * uRes.y)), 0., 1.);
  float mask = max(lato, pow(1. - smoothstep(0., 1., kv), 1.5));
  vec3 luce = L + vec3(.16, .15, .34);
  luce = mix(luce, vec3(dot(luce, vec3(.299, .587, .114))), .12);
  return col + luce * mask * .34;
}
// Il canvas sborda sopra e sotto la sezione: lì ripete il bordo e sfuma in trasparenza sul nero delle sezioni vicine
void main(){
  vec2 px = vUv * vec2(uRes.x, uRes.y + 2. * uBanda) - vec2(0., uBanda);
  float fuori = max(-px.y, px.y - uRes.y);
  vec3 col = lastra(vec2(px.x, clamp(px.y, .5, uRes.y - .5)));
  if (fuori <= 0.) { gl_FragColor = vec4(col, 1.); return; }
  // Fuori si somma come luce (alpha 0): sul nero ricrea il bordo, sopra i testi non li scurisce
  float a = pow(1. - smoothstep(0., 1., fuori / uBanda), 1.6);
  gl_FragColor = vec4(max(col - vec3(.043, .043, .063), 0.) * a, 0.);
}`;

type Card = {
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  k: number;
  copia: number;
  x: number;
  s: number;
  hover: number;
  inizioRev: number;
  durataRev: number;
  dentro: boolean;
  inGriglia: boolean;
  gr: [number, number, number, number];
  etichetta: HTMLSpanElement;
};

/** Galleria curva dello stack: card a "sorriso" guidate dallo scroll, titolo cifrato e lastra di vetro */
export function creaStack(el: Elementi, strumenti: Strumento[], opz: Opzioni) {
  const n = strumenti.length;
  const renderer = new THREE.WebGLRenderer({ canvas: el.canvas, antialias: true, alpha: true });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const dpr = Math.min(window.devicePixelRatio, 2);
  renderer.setPixelRatio(dpr);

  let W = el.stage.clientWidth;
  let H = el.stage.clientHeight;
  let mobile = W < 760;
  let CARD_W = mobile ? 0.4 : 0.174;
  let PITCH = mobile ? 0.41 : 0.1786;

  const camera = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, -1000, 1000);
  const scena = new THREE.Scene();
  const target = new THREE.WebGLRenderTarget(W * dpr, H * dpr);

  // Fondo piatto con leggera luce al centro e grana
  const fondoMat = new THREE.ShaderMaterial({
    vertexShader: VERT_PIENO,
    fragmentShader: FRAG_FONDO,
    uniforms: { uBase: { value: new THREE.Vector3(...PALETTE[0]) }, uTime: { value: 0 } },
    depthTest: false,
    depthWrite: false,
  });
  const fondo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), fondoMat);
  fondo.frustumCulled = false;
  fondo.renderOrder = -1;
  scena.add(fondo);
  let baseObiettivo = PALETTE[0];

  // Croce 3D che gira: più veloce quando il nastro scorre
  const croce = new THREE.Group();
  const croceMat = new THREE.MeshStandardMaterial({ color: 0x6a6880, metalness: 0.2, roughness: 0.35 });
  const braccioA = new THREE.Mesh(new THREE.BoxGeometry(1, 0.3, 0.3), croceMat);
  const braccioB = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1, 0.3), croceMat);
  croce.add(braccioA, braccioB);
  scena.add(croce);
  scena.add(new THREE.AmbientLight(0xffffff, 0.6));
  const luce1 = new THREE.DirectionalLight(0xffffff, 2.2);
  luce1.position.set(1, 1.2, 2);
  const luce2 = new THREE.DirectionalLight(0xb9a8ff, 1.2);
  luce2.position.set(-1.5, -0.6, 1);
  scena.add(luce1, luce2);

  const geo = new THREE.PlaneGeometry(1, 1, 48, 1);
  const textures = strumenti.map(() => new THREE.Texture());
  const cards: Card[] = [];
  for (let i = 0; i < n * 3; i++) {
    const k = i % n;
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT_CARD,
      fragmentShader: FRAG_CARD,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uX: { value: 0 },
        uS: { value: 1 },
        uGrid: { value: 0 },
        uMob: { value: 0 },
        uCardW: { value: CARD_W },
        uRes: { value: new THREE.Vector2(W, H) },
        uGR: { value: new THREE.Vector4() },
        uTex: { value: textures[k] },
        uReady: { value: 0 },
        uRev: { value: 0 },
        uSeed: { value: Math.random() * 100 },
        uHover: { value: 0 },
        uAlpha: { value: 1 },
        uSize: { value: new THREE.Vector2(1, 1) },
      },
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    scena.add(mesh);
    const etichetta = document.createElement("span");
    etichetta.textContent = strumenti[k].sigla;
    etichetta.className = "absolute top-0 left-0 origin-top-left whitespace-nowrap font-mono uppercase text-[max(9px,0.74vw)] tracking-[0.04em] text-[rgb(231_228_238/0.62)]";
    el.etichette.appendChild(etichetta);
    cards.push({ mesh, mat, k, copia: Math.floor(i / n), x: 0, s: 1, hover: 0, inizioRev: Infinity, durataRev: 0.75, dentro: false, inGriglia: i < n, gr: [0, 0, 1, 1], etichetta });
  }

  // Poster disegnati quando i font sono pronti
  document.fonts.ready.then(() => {
    strumenti.forEach((s, k) => {
      const t = new THREE.CanvasTexture(disegnaPoster(s, k));
      t.colorSpace = THREE.NoColorSpace;
      t.minFilter = THREE.LinearFilter;
      textures[k].dispose();
      textures[k] = t;
    });
    for (const c of cards) {
      c.mat.uniforms.uTex.value = textures[c.k];
      c.mat.uniforms.uReady.value = 1;
    }
  });

  // Passaggio finale: la lastra di vetro su tutto lo schermo
  const vetroMat = new THREE.ShaderMaterial({
    vertexShader: VERT_PIENO,
    fragmentShader: FRAG_VETRO,
    uniforms: { uScene: { value: target.texture }, uRes: { value: new THREE.Vector2(W * dpr, H * dpr) }, uTime: { value: 0 }, uBanda: { value: 0 } },
    depthTest: false,
    depthWrite: false,
  });
  const vetro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), vetroMat);
  vetro.frustumCulled = false;
  const scenaVetro = new THREE.Scene();
  scenaVetro.add(vetro);

  function layoutGriglia() {
    const cols = mobile ? (n > 9 ? 4 : 3) : Math.ceil(n / 2);
    const gap = (mobile ? 0.03 : 0.012) * W;
    const righe = Math.ceil(n / cols);
    // Con tante card si rimpiccioliscono per restare nello schermo
    const w = Math.min((mobile ? 0.27 : 0.13) * W, (0.9 * W - (cols - 1) * gap) / cols, (((mobile ? 0.72 : 0.62) * H - (righe - 1) * gap) / righe) * 0.68);
    const h = w / 0.68;
    const alto = H * 0.5 - (righe * h + (righe - 1) * gap) / 2 + h / 2;
    for (const c of cards) {
      const r = Math.floor(c.k / cols);
      const quanti = Math.min(cols, n - r * cols);
      const col = c.k - r * cols;
      const larghezza = quanti * w + (quanti - 1) * gap;
      c.gr = [-larghezza / 2 + w / 2 + col * (w + gap), alto + r * (h + gap), w, h];
    }
  }

  function ridimensiona() {
    W = el.stage.clientWidth;
    H = el.stage.clientHeight;
    mobile = W < 760;
    CARD_W = mobile ? 0.4 : 0.174;
    PITCH = mobile ? 0.41 : 0.1786;
    // Fascia del canvas che esce sopra e sotto la sezione
    const banda = Math.max(0, (el.canvas.clientHeight - H) / 2);
    renderer.setSize(W, H + 2 * banda, false);
    vetroMat.uniforms.uBanda.value = banda * dpr;
    target.setSize(W * dpr, H * dpr);
    vetroMat.uniforms.uRes.value.set(W * dpr, H * dpr);
    Object.assign(camera, { left: -W / 2, right: W / 2, top: H / 2, bottom: -H / 2 });
    camera.updateProjectionMatrix();
    const L = (mobile ? 0.2 : 0.07) * W;
    croce.scale.setScalar(L);
    croce.position.set(0, H / 2 - (mobile ? 0.7 : 0.76) * H, 0);
    for (const c of cards) {
      c.mat.uniforms.uRes.value.set(W, H);
      c.mat.uniforms.uMob.value = mobile ? 1 : 0;
      c.mat.uniforms.uCardW.value = CARD_W;
    }
    layoutGriglia();
  }
  ridimensiona();

  // Specchio su CPU dei calcoli del vertex shader: posizione a schermo di un punto della card
  function punto(c: Card, u: number, v: number, g: number) {
    const px = u - 0.5;
    const py = v - 0.5;
    const topB = mobile ? 0.29 : 0.217;
    const botB = mobile ? 0.63 : 0.659;
    const dxn = Math.abs(c.x + px * CARD_W);
    const topY = H * (topB - 0.03 * smooth(0.3, 0.45, dxn));
    const botY = H * (botB - 0.135 * smooth(0.12, 0.39, Math.abs(c.x)));
    const centro = (topY + botY) / 2;
    const hh = ((botY - topY) / 2) * c.s;
    const sx = mix(c.x * W + px * CARD_W * W * c.s, c.gr[0] + px * c.gr[2], g);
    const sy = mix(centro - py * 2 * hh, c.gr[1] - py * c.gr[3], g);
    return { x: W / 2 + sx, y: sy };
  }

  function sotto(c: Card, mx: number, my: number, g: number) {
    const sx = punto(c, 0, 0.5, g).x;
    const dx = punto(c, 1, 0.5, g).x;
    if (mx < sx || mx > dx) return false;
    const u = (mx - sx) / (dx - sx);
    return my > punto(c, u, 1, g).y && my < punto(c, u, 0, g).y;
  }

  // Suoni brevi a onda quadra, solo se attivati
  let audio: AudioContext | null = null;
  let suoni = false;
  function blip(f: number) {
    if (!suoni || !audio) return;
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.type = "square";
    o.frequency.value = f;
    g.gain.setValueAtTime(0.035, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.08);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + 0.09);
  }

  let pos = 0;
  let extra = 0;
  let obiettivo = 0;
  let griglia = false;
  let g = 0;
  let centro = -1;
  let fotogramma = 0;
  let mouse: { x: number; y: number } | null = null;
  let trascina: { x: number; extra: number; mosso: boolean } | null = null;
  let tempoInizio = -1;
  let rotCroce = 0;
  let ultimo = performance.now();
  let ultimoTesto = "";

  const progresso = () => {
    const r = el.track.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - window.innerHeight));
  };
  const scriviTitolo = (testo: string) => {
    if (testo === ultimoTesto) return;
    ultimoTesto = testo;
    el.titolo.textContent = testo;
    el.titolo.style.setProperty("--n", String(Math.max(8, testo.length)));
  };
  const codice = () => {
    const blocco = (len: number) => Array.from({ length: len }, () => LETTERE[Math.floor(Math.random() * LETTERE.length)]).join("");
    return `${blocco(2 + Math.floor(Math.random() * 2))} ${blocco(3 + Math.floor(Math.random() * 2))}`;
  };

  function fotogrammaLoop(ora: number) {
    const dt = Math.min(0.05, (ora - ultimo) / 1000);
    ultimo = ora;
    const sec = ora / 1000;
    fotogramma++;

    const prima = pos;
    obiettivo = progresso() * (n - 1) * PITCH + extra;
    pos += (obiettivo - pos) * (1 - Math.pow(1 - 0.12, dt * 30));
    const velocita = Math.abs(pos - prima) / Math.max(dt, 0.001);
    g += ((griglia ? 1 : 0) - g) * (1 - Math.pow(0.88, dt * 60));

    const base = fondoMat.uniforms.uBase.value as THREE.Vector3;
    base.set(mix(base.x, baseObiettivo[0], 0.05), mix(base.y, baseObiettivo[1], 0.05), mix(base.z, baseObiettivo[2], 0.05));
    fondoMat.uniforms.uTime.value = sec;
    vetroMat.uniforms.uTime.value = sec;

    const span = n * 3 * PITCH;
    let migliore = Infinity;
    let nuovoCentro = centro;
    let sopra: Card | null = null;
    for (let i = cards.length - 1; i >= 0; i--) {
      const c = cards[i];
      if (mouse && !sopra && (g < 0.5 ? Math.abs(c.x) < VISIBILE : c.inGriglia) && sotto(c, mouse.x, mouse.y, g)) sopra = c;
    }
    el.stage.style.cursor = sopra ? "pointer" : "";

    for (let i = 0; i < cards.length; i++) {
      const c = cards[i];
      const v = i * PITCH - pos;
      c.x = (((v + span / 2) % span) + span) % span - span / 2;
      if (Math.abs(c.x) < migliore) {
        migliore = Math.abs(c.x);
        nuovoCentro = c.k;
      }
      const dentro = g > 0.5 ? c.inGriglia : Math.abs(c.x) < VISIBILE;
      if (dentro && !c.dentro && tempoInizio >= 0) {
        c.inizioRev = sec + Math.random() * 0.12;
        c.durataRev = 0.75;
      }
      if (!dentro && g < 0.5) c.inizioRev = Infinity;
      c.dentro = dentro;

      const sopraQuesta = sopra === c;
      c.s = mix(c.s, sopraQuesta ? 1.015 : 1, 0.2);
      c.hover = mix(c.hover, sopraQuesta ? 1 : 0, 0.2);
      const rev = clamp((sec - c.inizioRev) / c.durataRev);
      const u = c.mat.uniforms;
      u.uX.value = c.x;
      u.uS.value = c.s;
      u.uGrid.value = g;
      u.uRev.value = rev;
      u.uHover.value = c.hover;
      u.uAlpha.value = c.inGriglia ? 1 : 1 - g;
      u.uGR.value.set(...c.gr);
      const topY = H * ((mobile ? 0.29 : 0.217) - 0.03 * smooth(0.3, 0.45, Math.abs(c.x)));
      const botY = H * ((mobile ? 0.63 : 0.659) - 0.135 * smooth(0.12, 0.39, Math.abs(c.x)));
      u.uSize.value.set(mix(CARD_W * W * c.s, c.gr[2], g), mix((botY - topY) * c.s, c.gr[3], g));
      c.mesh.visible = c.inGriglia || g < 0.99;

      // Etichetta sopra l'angolo in alto a sinistra, inclinata come il bordo della card
      const mostra = dentro && rev > 0 && (g < 0.5 || c.inGriglia);
      c.etichetta.style.opacity = mostra ? String(Math.min(1, rev * 1.5)) : "0";
      if (mostra) {
        const a = punto(c, 0, 1, g);
        const b = punto(c, 0.15, 1, g);
        const ang = Math.atan2(b.y - a.y, b.x - a.x);
        c.etichetta.style.transform = `translate(${a.x + 2}px, ${a.y - H * 0.006}px) rotate(${ang}rad) translateY(-100%)`;
      }
    }

    if (nuovoCentro !== centro) {
      centro = nuovoCentro;
      el.tacca.style.left = `${(centro / Math.max(1, n - 1)) * 100}%`;
      blip(1400);
    }
    if (Math.abs(obiettivo - pos) > 0.004) {
      if (fotogramma % 3 === 0) scriviTitolo(codice());
    } else scriviTitolo(strumenti[centro].nome.toUpperCase());

    const visibilitaUi = String(1 - g);
    el.titolo.style.opacity = visibilitaUi;
    el.regola.style.opacity = visibilitaUi;

    rotCroce += dt * (0.9 + Math.min(velocita * 30, 12));
    croce.rotation.set(0.45 + Math.sin(sec * 0.4) * 0.15, rotCroce, 0.2);
    croce.visible = g < 0.99;
    croce.scale.setScalar((mobile ? 0.2 : 0.07) * W * (1 - g));

    renderer.setRenderTarget(target);
    renderer.setClearColor(0x000000, 1);
    renderer.clear();
    renderer.render(scena, camera);
    renderer.setRenderTarget(null);
    renderer.render(scenaVetro, camera);
  }

  // Click sulla croce: salta avanti di qualche card
  function sullaCroce(mx: number, my: number) {
    const cx = W / 2;
    const cy = (mobile ? 0.7 : 0.76) * H;
    return g < 0.5 && Math.hypot(mx - cx, my - cy) < (mobile ? 0.2 : 0.07) * W * 0.6;
  }

  const posMouse = (e: PointerEvent) => {
    const r = el.stage.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const onMove = (e: PointerEvent) => {
    mouse = e.pointerType === "mouse" ? posMouse(e) : null;
    if (trascina) {
      const dx = e.clientX - trascina.x;
      if (Math.abs(dx) > 6) trascina.mosso = true;
      extra = trascina.extra - (dx / W) * 1.1;
    }
  };
  const onDown = (e: PointerEvent) => {
    if (e.target !== el.stage) return;
    trascina = { x: e.clientX, extra, mosso: false };
  };
  const onUp = (e: PointerEvent) => {
    const t = trascina;
    trascina = null;
    if (!t || t.mosso) return;
    const m = posMouse(e);
    if (sullaCroce(m.x, m.y)) {
      extra += PITCH * (3 + Math.floor(Math.random() * 4));
      blip(220);
      return;
    }
    for (let i = cards.length - 1; i >= 0; i--) {
      const c = cards[i];
      if ((g < 0.5 ? Math.abs(c.x) < VISIBILE : c.inGriglia) && sotto(c, m.x, m.y, g)) {
        blip(440);
        opz.onApri(c.k);
        return;
      }
    }
  };
  const onLeave = () => {
    mouse = null;
  };
  // Rotella orizzontale e frecce: lo scroll verticale resta alla pagina
  const onWheel = (e: WheelEvent) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    extra += e.deltaX * 0.00042 * (mobile ? 2 : 1);
  };
  const onKey = (e: KeyboardEvent) => {
    if (!attivo || griglia || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
    const nuovo = (Math.round(obiettivo / PITCH) + (e.key === "ArrowRight" ? 1 : -1)) * PITCH;
    extra += nuovo - obiettivo;
  };

  el.stage.addEventListener("pointermove", onMove);
  el.stage.addEventListener("pointerdown", onDown);
  window.addEventListener("pointerup", onUp);
  el.stage.addEventListener("pointerleave", onLeave);
  el.stage.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("keydown", onKey);

  let raf = 0;
  let attivo = false;
  const loop = (ora: number) => {
    fotogrammaLoop(ora);
    raf = requestAnimationFrame(loop);
  };
  const avvia = () => {
    if (attivo) return;
    attivo = true;
    if (tempoInizio < 0) {
      // Prima apparizione: le card si rivelano a partire dal centro
      tempoInizio = performance.now() / 1000;
      pos = progresso() * (n - 1) * PITCH + extra;
      for (const c of cards) {
        const v = cards.indexOf(c) * PITCH - pos;
        const span = n * 3 * PITCH;
        const x = (((v + span / 2) % span) + span) % span - span / 2;
        c.inizioRev = tempoInizio + 0.2 + Math.abs(x) * 0.8;
        c.durataRev = 0.9;
        c.dentro = Math.abs(x) < VISIBILE;
      }
    }
    ultimo = performance.now();
    raf = requestAnimationFrame(loop);
  };
  const ferma = () => {
    attivo = false;
    cancelAnimationFrame(raf);
  };
  const osservatore = new IntersectionObserver(([e]) => (e.isIntersecting ? avvia() : ferma()));
  const ro = new ResizeObserver(() => ridimensiona());
  document.fonts.ready.then(() => {
    osservatore.observe(el.track);
    ro.observe(el.stage);
  });

  return {
    griglia(on: boolean) {
      griglia = on;
      const sec = performance.now() / 1000;
      if (on) {
        // In griglia resta la copia di ogni card più vicina al centro
        for (let k = 0; k < n; k++) {
          const copie = cards.filter((c) => c.k === k);
          const scelta = copie.reduce((a, b) => (Math.abs(b.x) < Math.abs(a.x) ? b : a));
          for (const c of copie) c.inGriglia = c === scelta;
        }
      }
      for (const c of cards) {
        c.inizioRev = sec + Math.random() * 0.12;
        c.durataRev = 0.75;
      }
    },
    palette(i: number) {
      baseObiettivo = PALETTE[i] ?? PALETTE[0];
    },
    suoni(on: boolean) {
      suoni = on;
      if (on) {
        audio ??= new AudioContext();
        blip(660);
      }
    },
    dispose() {
      ferma();
      osservatore.disconnect();
      ro.disconnect();
      el.stage.removeEventListener("pointermove", onMove);
      el.stage.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      el.stage.removeEventListener("pointerleave", onLeave);
      el.stage.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      for (const c of cards) {
        c.mat.dispose();
        c.etichetta.remove();
      }
      for (const t of textures) t.dispose();
      geo.dispose();
      fondoMat.dispose();
      vetroMat.dispose();
      croceMat.dispose();
      braccioA.geometry.dispose();
      braccioB.geometry.dispose();
      target.dispose();
      renderer.dispose();
      void audio?.close();
    },
  };
}

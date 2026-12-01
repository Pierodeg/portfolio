import * as THREE from "three";

export type CardNastro = { titolo: string; slug: string; video?: string; immagine?: string };

type Elementi = {
  track: HTMLElement;
  stage: HTMLElement;
  canvas: HTMLCanvasElement;
  l1: HTMLElement;
  l2: HTMLElement;
  cap: HTMLElement;
  /** Spariscono nel primo 5% dello scroll (bagliore, linea con il +, etichetta) */
  intro: HTMLElement[];
  rule: HTMLElement;
  nome: HTMLElement;
  /** Riga in fondo: con le card in una colonna sparisce mentre si mettono in griglia */
  piede: HTMLElement;
};

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);
const out = (t: number) => 1 - (1 - t) ** 3;
const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));

// Valori del prompt: rotaia, card, griglia e tempi
const FOV = 35;
const SAMPLES = 1200;
const PH0 = -1.5;
const PH1 = Math.PI * 2 + 1.35;
const CARD_W = 2.1;
const CARD_H = 1.32;
const GAP = 0.03;
const STEP = CARD_W + GAP;
const NX = 28;
const NY = 3;
const GZ = 8;
const RIB_A = 0.14;
const RIB_B = 0.63;
const NASTRO_MIN = 8;
// Durata del volo di una card verso la griglia e tempo che la sezione dura dopo l'ultimo atterraggio
const VOLO = 0.13;
const CODA = 0.02;
// Sotto questa larghezza (come max-[760px] di NastroProgetti) la camera si avvicina al nastro di questo fattore
const MOBILE = 760;
const ZOOM_TELEFONO = 0.5;
// Con le card in una colonna: spazio libero in px sopra (la barra) e sotto la griglia
const SOPRA = 80;
const SOTTO = 32;

const vs = `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const fs = `uniform sampler2D map;uniform vec2 cover;uniform float aspect,ready,radius;varying vec2 vUv;
void main(){
  vec2 q=(abs(vUv-.5)-.5)*vec2(aspect,1.)+radius;
  float d=length(max(q,0.))+min(max(q.x,q.y),0.)-radius;
  float px=fwidth(d),a=1.-smoothstep(-px,px,d);
  if(a<.01)discard;
  vec2 uv=vUv;if(!gl_FrontFacing)uv.x=1.-uv.x;
  vec3 c=mix(vec3(.075),texture2D(map,(uv-.5)*cover+.5).rgb,ready);
  float edge=smoothstep(-.012-px,-.012,d);
  gl_FragColor=vec4(mix(c,vec3(1.),edge*.1),a);
}`;

// Card segnaposto finché il progetto non ha video o immagine: titolo in Tektur su motivo a punti
function texturaSegnaposto(titolo: string) {
  const w = 1024;
  const h = Math.round(w / (CARD_W / CARD_H));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const x = c.getContext("2d");
  if (!x) return new THREE.CanvasTexture(c);
  const famiglia = getComputedStyle(document.documentElement).getPropertyValue("--font-tektur").trim() || "sans-serif";
  const mono = getComputedStyle(document.documentElement).getPropertyValue("--font-geist-mono").trim() || "monospace";
  x.fillStyle = "#15151c";
  x.fillRect(0, 0, w, h);
  x.fillStyle = "#2a2a35";
  for (let yy = 12; yy < h; yy += 22) for (let xx = 12; xx < w; xx += 22) x.fillRect(xx, yy, 3, 3);
  x.fillStyle = "#8b7cf6";
  x.font = `500 26px ${mono}`;
  x.fillText("// PROGETTO", 48, 70);
  x.fillStyle = "#f3f2ee";
  let size = 110;
  x.font = `800 ${size}px ${famiglia}`;
  while (x.measureText(titolo.toUpperCase()).width > w - 96 && size > 40) {
    size -= 4;
    x.font = `800 ${size}px ${famiglia}`;
  }
  x.textBaseline = "middle";
  x.fillText(titolo.toUpperCase(), 48, h / 2);
  x.fillStyle = "#a3a2ad";
  x.font = `500 22px ${mono}`;
  x.fillText("VIDEO IN ARRIVO", 48, h - 56);
  return new THREE.CanvasTexture(c);
}

/** Nastro di card video che gira intorno alla camera allo scroll, poi si posa in una griglia */
export function creaNastro(el: Elementi, progetti: CardNastro[], onApri: (slug: string) => void) {
  const renderer = new THREE.WebGLRenderer({ canvas: el.canvas, antialias: true, alpha: true });
  renderer.setClearColor(0, 0);
  // Passaggio lineare: i video mantengono i loro colori
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);

  /* ---------- rotaia ---------- */
  let PATH_L = 1;
  const pathP: THREE.Vector3[] = [];
  const pathT: THREE.Vector3[] = [];
  {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 160; i++) {
      const t = i / 160;
      const ph = mix(PH0, PH1, t);
      const cs = Math.cos(ph);
      const u = 2 * t - 1;
      // Un arco basso vicino alla camera, poi lunghi tratti lontani
      const depth = cs > 0 ? 7.6 + 16.4 * cs ** 0.9 : 7.6 + 2.2 * cs;
      const edge = 0.84 + 0.5 * span(0.14 - t, 0, 0.14) + 0.8 * span(t, 0.84, 1);
      pts.push(new THREE.Vector3(edge * Math.sin(ph) * depth * 0.561, 0.5 * Math.sign(u) * Math.abs(u) ** 1.4 * depth * 0.63, -depth));
    }
    const path = new THREE.CatmullRomCurve3(pts, false, "centripetal");
    path.arcLengthDivisions = 1500;
    PATH_L = path.getLength();
    for (let i = 0; i <= SAMPLES; i++) {
      const u = i / SAMPLES;
      pathP.push(path.getPointAt(u));
      pathT.push(path.getTangentAt(u));
    }
  }
  const at = (s: number, op: THREE.Vector3, ot: THREE.Vector3) => {
    const f = clamp(s / PATH_L) * SAMPLES;
    const i = Math.min(SAMPLES - 1, Math.floor(f));
    const k = f - i;
    op.lerpVectors(pathP[i], pathP[i + 1], k);
    ot.lerpVectors(pathT[i], pathT[i + 1], k).normalize();
  };

  /* ---------- card ---------- */
  // Il nastro ha almeno 8 card: con pochi progetti li ripete; in griglia vanno i progetti veri (max 6)
  const nGriglia = Math.min(6, progetti.length);
  const nNastro = Math.max(NASTRO_MIN, progetti.length);
  const cards = Array.from({ length: nNastro }, (_, i) => {
    const dati = progetti[i % progetti.length];
    const geo = new THREE.PlaneGeometry(1, 1, NX, NY);
    const mat = new THREE.ShaderMaterial({
      vertexShader: vs,
      fragmentShader: fs,
      transparent: true,
      side: THREE.DoubleSide,
      uniforms: {
        map: { value: null as THREE.Texture | null },
        cover: { value: new THREE.Vector2(1, 1) },
        aspect: { value: CARD_W / CARD_H },
        ready: { value: 0 },
        radius: { value: 0.018 },
      },
    });
    const copri = (vw: number, vh: number) => {
      const va = vw / vh;
      const ca = CARD_W / CARD_H;
      mat.uniforms.cover.value.set(va > ca ? ca / va : 1, va > ca ? 1 : va / ca);
      mat.uniforms.ready.value = 1;
    };
    let video: HTMLVideoElement | null = null;
    let tex: THREE.Texture;
    if (dati.video) {
      video = document.createElement("video");
      Object.assign(video, { muted: true, loop: true, playsInline: true, preload: "auto", src: dati.video });
      video.setAttribute("playsinline", "");
      tex = new THREE.VideoTexture(video);
      video.addEventListener("loadeddata", () => video && copri(video.videoWidth, video.videoHeight));
    } else if (dati.immagine) {
      tex = new THREE.TextureLoader().load(dati.immagine, (t) => {
        const img = t.image as { width: number; height: number };
        copri(img.width, img.height);
      });
    } else {
      tex = texturaSegnaposto(dati.titolo);
      copri(CARD_W, CARD_H);
    }
    tex.colorSpace = THREE.NoColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    mat.uniforms.map.value = tex;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return { i, dati, video, tex, geo, mat, mesh, rect: null as ReturnType<typeof grid> | null };
  });

  // I segnaposto usano Tektur: si ridisegnano quando il font è pronto
  document.fonts.ready.then(() => {
    for (const c of cards) {
      if (c.dati.video || c.dati.immagine) continue;
      c.tex.dispose();
      c.tex = texturaSegnaposto(c.dati.titolo);
      c.tex.colorSpace = THREE.NoColorSpace;
      c.tex.minFilter = THREE.LinearFilter;
      c.tex.generateMipmaps = false;
      c.mat.uniforms.map.value = c.tex;
    }
  });

  // Ogni card parte verso la griglia appena lascia la rotaia
  const partenza = (i: number) => mix(RIB_A, RIB_B, (PATH_L - CARD_W + i * STEP) / (PATH_L + cards.length * STEP));
  // La sezione finisce poco dopo che l'ultima card è atterrata: niente scroll a vuoto prima di Stack
  const fine = partenza(nGriglia - 1) + VOLO + CODA;
  el.track.style.height = `calc(100svh + ${(fine * 500).toFixed(2)}svh)`;

  /* ---------- griglia ---------- */
  let W = 1;
  let H = 1;
  let asp = 1;
  let cols = 3;
  let rows = 1;
  let tanH = 0.3153;
  let corsaFinale = 76;
  const resize = () => {
    W = el.stage.clientWidth;
    H = el.stage.clientHeight;
    if (!W || !H) return;
    asp = W / H;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W, H, false);
    camera.aspect = asp;
    // Sotto il 16:9 si ricalcola il campo visivo: la larghezza resta fissa e il nastro non si schiaccia.
    // Sul telefono la camera si avvicina: card più grandi, il nastro esce un po' dai lati
    const larghezzaVista = 0.561 * (W < MOBILE ? ZOOM_TELEFONO : 1);
    camera.fov = asp < 16 / 9 ? (Math.atan(larghezzaVista / asp) * 360) / Math.PI : FOV;
    camera.updateProjectionMatrix();
    tanH = Math.tan((camera.fov * Math.PI) / 360);
    // Su schermi stretti una colonna finché i progetti sono al massimo 3
    cols = asp < 0.9 ? (nGriglia <= 3 ? 1 : 2) : 3;
    rows = Math.ceil(nGriglia / cols);
    // Il titolo deve uscire del tutto: 76vw come nel prompt, di più se il titolo è più largo dello schermo
    const larghezza = Math.max(el.l1.firstElementChild?.clientWidth ?? 0, el.l2.firstElementChild?.clientWidth ?? 0);
    corsaFinale = Math.max(76, ((larghezza / 2 + 0.075 * W + 24) / W) * 100 + 50);
  };
  function grid(i: number) {
    const vh = 2 * GZ * tanH;
    const vw = vh * asp;
    const ca = CARD_W / CARD_H;
    // In una colonna le card sono larghe al massimo il 92% e riempiono l'altezza tra la barra e il fondo, centrate lì
    const px = vh / H;
    const gw =
      cols === 1 ? Math.min(vw * 0.92, ((H - SOPRA - SOTTO) * px) / (rows / ca + 0.017 * 1.6 * (rows - 1))) : vw * (cols === 3 ? 0.74 : 0.88);
    const cy = cols === 1 ? ((SOTTO - SOPRA) / 2) * px : 0;
    const gap = gw * 0.017;
    const cw = (gw - gap * (cols - 1)) / cols;
    const ch = cw / ca;
    const gh = ch * rows + gap * 1.6 * (rows - 1);
    const c = i % cols;
    const r = Math.floor(i / cols);
    return { x: -gw / 2 + cw / 2 + c * (cw + gap), y: cy + gh / 2 - ch / 2 - r * (ch + gap * 1.6), w: cw, h: ch, vw, vh, c, r };
  }

  /* ---------- pose ---------- */
  const op = new THREE.Vector3();
  const ot = new THREE.Vector3();
  const up = new THREE.Vector3();
  const Y = new THREE.Vector3(0, 1, 0);
  const vp = new THREE.Vector3();
  function poseRibbon(c: (typeof cards)[number], head: number) {
    const pos = c.geo.attributes.position;
    const centre = head - c.i * STEP;
    for (let iy = 0; iy <= NY; iy++) {
      for (let ix = 0; ix <= NX; ix++) {
        const k = iy * (NX + 1) + ix;
        const lu = ix / NX - 0.5;
        const lv = 0.5 - iy / NY;
        at(centre + lu * CARD_W, op, ot);
        // Il foglio resta dritto e si piega un poco nella curva
        up.copy(Y).addScaledVector(ot, -Y.dot(ot)).normalize();
        vp.copy(op).addScaledVector(up, lv * CARD_H);
        pos.setXYZ(k, vp.x, vp.y, vp.z);
      }
    }
    pos.needsUpdate = true;
  }
  function poseGrid(c: (typeof cards)[number], q: number) {
    const g = grid(c.i);
    const pos = c.geo.attributes.position;
    // In una colonna le righe sopra il centro volano su, quelle sotto giù e quella di mezzo di lato: in volo non si incrociano
    const dy = cols === 1 ? Math.sign((rows - 1) / 2 - g.r) : g.r < rows / 2 ? 1 : -1;
    const dx = cols === 1 ? (dy === 0 ? 1 : 0) : (g.c - (cols - 1) / 2) * 1.2;
    const ox = dx * g.vw * 0.62 * (1 - q);
    const oy = dy * g.vh * (g.c === 1 ? 0.95 : 0.34) * (1 - q);
    const tilt = (1 - q) * 0.22 * (g.c - 1 || 0.5) * dy;
    const cs = Math.cos(tilt);
    const sn = Math.sin(tilt);
    for (let iy = 0; iy <= NY; iy++) {
      for (let ix = 0; ix <= NX; ix++) {
        const k = iy * (NX + 1) + ix;
        const x = (ix / NX - 0.5) * g.w;
        const y = (0.5 - iy / NY) * g.h;
        pos.setXYZ(k, g.x + ox + x * cs - y * sn, g.y + oy + x * sn + y * cs, -GZ - (1 - q) * 0.6 * Math.sin((ix / NX) * Math.PI));
      }
    }
    pos.needsUpdate = true;
    // Cliccabile appena atterrata
    c.rect = q > 0.95 ? g : null;
  }

  /* ---------- scroll ---------- */
  let target = 0;
  let p = 0;
  const leggiScroll = () => {
    const r = el.track.getBoundingClientRect();
    target = clamp(-r.top / (r.height - el.stage.clientHeight || 1));
  };

  function render() {
    // I tempi sono scritti per una corsa più lunga: la sezione finisce poco dopo che la griglia si è composta
    const pp = p * fine;
    // Il titolo attraversa la pagina in direzioni opposte
    const rise = 1 - out(span(pp, 0, 0.12));
    const run = mix(-50, corsaFinale, span(pp, 0, 0.58));
    el.l1.style.transform = `translate3d(${run}vw,${rise * 34}vh,0)`;
    el.l2.style.transform = `translate3d(${-run}vw,${rise * 34}vh,0)`;
    el.cap.style.opacity = String(1 - span(pp, 0.52, 0.57));
    el.cap.style.transform = `translate(-50%,calc(-50% + ${rise * 34}vh))`;
    const intro = 1 - span(pp, 0, 0.05);
    for (const e of el.intro) e.style.opacity = String(intro);
    // La linea tra le righe si completa appena prima della fine
    el.rule.style.transform = `scaleX(${rows > 1 ? ease(span(pp, fine - 0.12, fine - 0.02)) : 0})`;
    // Prima il nastro, poi la griglia
    const pr = span(pp, RIB_A, RIB_B);
    const head = mix(0, PATH_L + cards.length * STEP, pr);
    const end = PATH_L - CARD_W;
    // La colonna di card arriva fin quasi al fondo: la riga sparisce mentre vola la prima
    const piede = cols === 1 ? 1 - span(pp, partenza(0), partenza(0) + 0.08) : 1;
    el.piede.style.opacity = String(piede);
    el.piede.style.visibility = piede > 0 ? "" : "hidden";
    for (const c of cards) {
      const s = head - c.i * STEP;
      if (s < end) {
        c.mesh.visible = s > CARD_W;
        c.rect = null;
        if (c.mesh.visible) poseRibbon(c, head);
      } else if (c.i < nGriglia) {
        // Ogni card vola al suo posto appena lascia la rotaia: lo schermo non resta mai vuoto
        const st = partenza(c.i);
        const q = out(span(pp, st, st + VOLO));
        c.mesh.visible = q > 0.001;
        if (c.mesh.visible) poseGrid(c, q);
        else c.rect = null;
      } else {
        c.mesh.visible = false;
        c.rect = null;
      }
    }
    renderer.render(scene, camera);
  }

  /* ---------- passaggio del mouse e click sulla griglia ---------- */
  let sotto: (typeof cards)[number] | null = null;
  const cardSotto = (e: MouseEvent) => {
    const r = el.stage.getBoundingClientRect();
    const nx = (e.clientX - r.left) / W - 0.5;
    const ny = 0.5 - (e.clientY - r.top) / H;
    let hit: (typeof cards)[number] | null = null;
    for (const c of cards) {
      const g = c.rect;
      if (!g) continue;
      const x = nx * g.vw;
      const y = ny * g.vh;
      if (Math.abs(x - g.x) < g.w / 2 && Math.abs(y - g.y) < g.h / 2) hit = c;
    }
    return hit;
  };
  const onMove = (e: PointerEvent) => {
    // Al tocco il nome finirebbe sotto il dito o fuori dallo schermo: solo col mouse
    sotto = e.pointerType === "mouse" ? cardSotto(e) : null;
    el.nome.style.opacity = sotto ? "1" : "0";
    el.stage.style.cursor = sotto ? "pointer" : "";
    if (sotto) {
      const r = el.stage.getBoundingClientRect();
      el.nome.textContent = sotto.dati.titolo;
      el.nome.style.transform = `translate(${e.clientX - r.left + 14}px,${e.clientY - r.top + 16}px)`;
    }
  };
  const onClick = (e: MouseEvent) => {
    const hit = cardSotto(e);
    if (hit) onApri(hit.dati.slug);
  };

  /* ---------- ciclo ---------- */
  let frame = 0;
  const loop = () => {
    leggiScroll();
    p += (target - p) * 0.09;
    if (Math.abs(target - p) < 0.00005) p = target;
    for (const c of cards) {
      if (!c.video) continue;
      // I video girano solo quando la loro card è visibile
      if (c.mesh.visible && c.video.paused) c.video.play().catch(() => {});
      else if (!c.mesh.visible && !c.video.paused) c.video.pause();
    }
    render();
    frame = requestAnimationFrame(loop);
  };
  const avvia = () => {
    if (!frame) frame = requestAnimationFrame(loop);
  };
  const ferma = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    for (const c of cards) c.video?.pause();
  };

  resize();
  leggiScroll();
  p = target;
  // Scritte e card subito al punto giusto, senza aspettare il primo fotogramma
  render();
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(el.stage);
  // Fuori dallo schermo la sezione non disegna e i video sono in pausa
  const viewObserver = new IntersectionObserver(([entry]) => (entry.isIntersecting ? avvia() : ferma()));
  viewObserver.observe(el.track);
  el.stage.addEventListener("pointermove", onMove);
  el.stage.addEventListener("click", onClick);

  return {
    dispose() {
      ferma();
      resizeObserver.disconnect();
      viewObserver.disconnect();
      el.track.style.height = "";
      el.stage.removeEventListener("pointermove", onMove);
      el.stage.removeEventListener("click", onClick);
      for (const c of cards) {
        if (c.video) {
          c.video.removeAttribute("src");
          c.video.load();
        }
        c.tex.dispose();
        c.geo.dispose();
        c.mat.dispose();
      }
      renderer.dispose();
    },
  };
}

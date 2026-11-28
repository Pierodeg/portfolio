import * as THREE from "three";
import type { DatiPunti } from "./decodifica";
import { SCIA, bustoFragment, bustoVertex, luceFragment, luceVertex } from "./shader";

const NOTTE = 0x0b0b10;
// Colori passati come valori sRGB grezzi: gli shader li scrivono così come sono
const rgb = (hex: string) =>
  new THREE.Vector3(parseInt(hex.slice(1, 3), 16) / 255, parseInt(hex.slice(3, 5), 16) / 255, parseInt(hex.slice(5, 7), 16) / 255);
const INCHIOSTRO = rgb("#cfcde0");
const CREMA = rgb("#f3f2ee");
const VIOLA = rgb("#8b7cf6");

const sm = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const TARGET = new THREE.Vector3(0, -0.15, 0);
const TAN15 = Math.tan(THREE.MathUtils.degToRad(15));
const PIANO_LUCE = new THREE.Plane(new THREE.Vector3(0, 0, 1), -2.6);

type Opzioni = {
  ridotto: boolean;
  onPronto: () => void;
  /** Uscita dell'hero allo scroll, da 0 (in cima) a 1 (hero uscito), a ogni fotogramma */
  onProgresso: (p: number) => void;
};

const materiale = (vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform>) =>
  new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

/**
 * Crea la scena del busto dentro `stage` (schermo + fascia sfumata sotto);
 * `cornice` è la parte alta grande come lo schermo, su cui si inquadra il busto;
 * `area` riceve gli eventi del puntatore, `sezione` è l'hero da cui si calcola la transizione allo scroll
 */
export function creaScena(
  stage: HTMLElement,
  cornice: HTMLElement,
  area: HTMLElement,
  sezione: HTMLElement,
  dati: DatiPunti,
  { ridotto, onPronto, onProgresso }: Opzioni,
) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  // Trasparente: sotto si vede lo sfondo del sito
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(NOTTE, 0);
  renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

  // Busto
  const n = dati.conteggio;
  const geoBusto = new THREE.BufferGeometry();
  geoBusto.setAttribute("position", new THREE.BufferAttribute(dati.posizioni, 3));
  geoBusto.setAttribute("normal", new THREE.BufferAttribute(dati.normali, 3));
  geoBusto.setAttribute("aRand", new THREE.BufferAttribute(Float32Array.from({ length: n }, Math.random), 1));
  geoBusto.setAttribute("aShade", new THREE.BufferAttribute(dati.ombre, 2));
  geoBusto.setAttribute("aPart", new THREE.BufferAttribute(dati.parti, 1));
  const u = {
    uTime: { value: 0 },
    uAssemble: { value: ridotto ? 1 : 0 },
    uSize: { value: 26 * dpr },
    uGlint: { value: -9 },
    uShine: { value: 99 },
    uHead: { value: new THREE.Vector2() },
    uLight: { value: new THREE.Vector3(-1.4, 1.2, 1.6) },
    uRingCenter: { value: TARGET.clone() },
    uRingRadius: { value: 1 },
    uCamPos: { value: new THREE.Vector3() },
    uTrail: { value: Array.from({ length: SCIA }, () => new THREE.Vector4()) },
    uDissolve: { value: 0 },
    uFine: { value: 0 },
    // Con le animazioni ridotte i punti non si spostano: svaniscono e basta
    uDrift: { value: ridotto ? 0 : 1 },
    uInk: { value: INCHIOSTRO },
    uBlue: { value: VIOLA },
    uCream: { value: CREMA },
  };
  const matBusto = materiale(bustoVertex, bustoFragment, u);
  const busto = new THREE.Points(geoBusto, matBusto);

  // Luce che segue il cursore
  const geoLuce = new THREE.BufferGeometry();
  geoLuce.setAttribute("position", new THREE.BufferAttribute(new Float32Array(3), 3));
  const uLuce = { uLight: u.uLight, uOn: { value: ridotto ? 1 : 0 }, uDpr: { value: dpr } };
  const matLuce = materiale(luceVertex, luceFragment, uLuce);
  const luce = new THREE.Points(geoLuce, matLuce);

  for (const o of [busto, luce]) {
    o.frustumCulled = false;
    scene.add(o);
  }

  const resize = () => {
    const w = stage.clientWidth;
    const hTotale = stage.clientHeight;
    const h = cornice.clientHeight || hTotale;
    if (!w || !hTotale) return;
    const banda = Math.max(0, hTotale - h);
    renderer.setSize(w, hTotale, false);
    // Vista alta 4,7 unità sullo schermo, o più larga se è stretto
    const dist = Math.max(2.35 / TAN15, 1.7 / (TAN15 * (w / h)));
    // Il canvas è più alto dello schermo: si inquadra una vista più grande e se ne disegna
    // la parte che parte dall'inquadratura normale e prosegue in basso nella fascia
    const hVirtuale = h + 2 * banda;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan((TAN15 * hVirtuale) / h));
    camera.aspect = w / hVirtuale;
    camera.setViewOffset(w, hVirtuale, 0, banda, w, h + banda);
    camera.position.set(0, -0.15, dist);
    camera.lookAt(TARGET);
    camera.updateProjectionMatrix();
    // L'anello WebGL coincide con l'anello SVG del loader (raggio 92 px)
    u.uRingRadius.value = 92 * ((2 * dist * TAN15) / h);
    u.uCamPos.value.copy(camera.position);
  };
  resize();

  // Puntatore
  const ndc = new THREE.Vector2();
  const raycaster = new THREE.Raycaster();
  let puntatore = false;
  let ultimoTocco = 0;
  const onMove = (e: PointerEvent) => {
    const r = area.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    puntatore = true;
    ultimoTocco = e.pointerType === "mouse" ? 0 : performance.now();
  };
  const onLeave = (e: PointerEvent) => {
    if (e.pointerType === "mouse") puntatore = false;
  };
  area.addEventListener("pointermove", onMove);
  area.addEventListener("pointerdown", onMove);
  area.addEventListener("pointerleave", onLeave);

  const glint0 = dati.glint[0] - 0.15;
  const glint1 = dati.glint[1] + 0.15;
  const lisciatura = (rate: number, dt: number) => 1 - Math.exp(-dt * rate);
  const bersaglio = new THREE.Vector3();
  const testa = new THREE.Vector2();
  const testaBersaglio = new THREE.Vector2();
  const scia = u.uTrail.value;

  let t = 0;
  let ultimo = performance.now();
  let frame = 0;
  let pronto = false;
  let luceOn = ridotto ? 1 : 0;

  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - ultimo) / 1000);
    ultimo = now;
    t += dt;

    const assemble = ridotto ? 1 : Math.min(1, t / 2.6);
    u.uAssemble.value = assemble;
    u.uTime.value = ridotto ? 0 : t;
    if (!pronto && assemble > 0.55) {
      pronto = true;
      onPronto();
    }
    if (!ridotto) {
      luceOn += (Math.min(1, 1.6 * assemble) - luceOn) * lisciatura(4, dt);
    }

    // Uscita allo scroll: all'inizio l'hero è fermo, poi sale e le particelle scendono nella fascia
    // in fondo all'hero, dove svaniscono
    const r = sezione.getBoundingClientRect();
    const p = r.height > 0 ? Math.min(1, Math.max(0, -r.top / r.height)) : 0;
    const dissolve = sm(0.03, 0.5, p);
    const fine = sm(0.5, 0.9, p);
    u.uDissolve.value = dissolve;
    u.uFine.value = fine;
    uLuce.uOn.value = luceOn * (1 - dissolve);
    onProgresso(p);

    // Fascia di luce, una volta sola
    if (!ridotto && t >= 2.34 && t <= 4.54) {
      const s = (t - 2.34) / 2.2;
      u.uShine.value = 2.8 - (1 - (1 - s) ** 2) * 7.4;
    } else u.uShine.value = 99;

    // Riflesso sulla visiera ogni 4,2 s
    const g = ((t - 4.6) % 4.2) / 0.9;
    u.uGlint.value = !ridotto && t >= 4.6 && g <= 1 ? glint0 + g * (glint1 - glint0) : -9;

    const attivo = puntatore && (!ultimoTocco || now - ultimoTocco < 1500);
    if (attivo) {
      raycaster.setFromCamera(ndc, camera);
      raycaster.ray.intersectPlane(PIANO_LUCE, bersaglio);
      testaBersaglio.set(0.5 * ndc.x, 0.18 * ndc.y);
    } else {
      bersaglio.set(1.9 * Math.sin(0.45 * t), 0.5 + 0.8 * Math.cos(0.33 * t), 2.6);
      testaBersaglio.set(0.35 * Math.sin(0.45 * t), 0.12 * Math.cos(0.33 * t));
    }
    if (ridotto) u.uLight.value.copy(bersaglio);
    else {
      u.uLight.value.lerp(bersaglio, lisciatura(5, dt));
      testa.lerp(testaBersaglio, lisciatura(attivo ? 3 : 1.5, dt));
    }
    u.uHead.value.set(testa.x, -testa.y);

    // Scia: i punti si aprono solo mentre il cursore si muove, da fermo si richiudono e resta la luce
    for (const s of scia) s.w *= Math.exp(-dt * 2.2);
    if (attivo && !ridotto) {
      const d = raycaster.ray.direction;
      const primo = scia[0];
      if (Math.hypot(primo.x - d.x, primo.y - d.y, primo.z - d.z) > 0.004) {
        for (let i = SCIA - 1; i > 0; i--) scia[i].copy(scia[i - 1]);
        primo.set(d.x, d.y, d.z, 1);
      }
    }

    renderer.render(scene, camera);
    frame = requestAnimationFrame(tick);
  };

  const avvia = () => {
    if (frame) return;
    ultimo = performance.now();
    frame = requestAnimationFrame(tick);
  };
  const ferma = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(stage);
  // Fuori dallo schermo la scena non disegna
  const viewObserver = new IntersectionObserver(([entry]) => (entry.isIntersecting ? avvia() : ferma()));
  viewObserver.observe(stage);

  return {
    dispose() {
      ferma();
      resizeObserver.disconnect();
      viewObserver.disconnect();
      area.removeEventListener("pointermove", onMove);
      area.removeEventListener("pointerdown", onMove);
      area.removeEventListener("pointerleave", onLeave);
      for (const o of [geoBusto, geoLuce, matBusto, matLuce]) o.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

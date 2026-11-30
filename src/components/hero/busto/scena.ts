import * as THREE from "three";
import type { DatiPunti } from "./decodifica";
import { puntiDaAnimazione, puntiDallaFoto } from "./fotoPunti";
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
// Sotto questa larghezza (md di Chi sono) la foto si smonta prima e la corsa verso Cosa faccio parte più in basso
const MOBILE = 768;

type Opzioni = {
  ridotto: boolean;
  onPronto: () => void;
  /** Uscita dell'hero allo scroll, da 0 (in cima) a 1 (hero uscito), a ogni fotogramma */
  onProgresso: (p: number) => void;
  /** Foto di Chi sono (con data-foto-busto = file da leggere): scorrendo i punti vanno a comporla */
  foto: HTMLImageElement | null;
  /** Prima animazione di Cosa faccio (data-traguardo-foto): scorrendo ancora i punti lasciano la foto e vanno a comporla */
  cosa: HTMLElement | null;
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
 * Crea la scena del busto per `stage` (schermo + fascia sotto);
 * `cornice` è la parte alta grande come lo schermo, su cui si inquadra il busto;
 * `area` riceve gli eventi del puntatore, `sezione` è l'hero da cui si calcola la transizione allo scroll
 */
export function creaScena(
  stage: HTMLElement,
  cornice: HTMLElement,
  area: HTMLElement,
  sezione: HTMLElement,
  dati: DatiPunti,
  { ridotto, onPronto, onProgresso, foto, cosa }: Opzioni,
) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  // Trasparente: sotto si vede lo sfondo del sito. Fisso e grande come lo schermo, così i punti
  // possono uscire dall'hero e raggiungere la foto; l'inquadratura segue la posizione di `stage`
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(NOTTE, 0);
  // 100lvh: copre anche lo spazio lasciato dalla barra del browser mobile quando si nasconde
  renderer.domElement.style.cssText = "position:fixed;inset:0;width:100%;height:100lvh;display:block;pointer-events:none;z-index:0";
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
  // Posto e colore di ogni punto sulla foto: si riempiono quando la foto è letta
  const attrPosto = new THREE.BufferAttribute(new Float32Array(n * 2), 2);
  const attrColore = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
  geoBusto.setAttribute("aPosto", attrPosto);
  geoBusto.setAttribute("aColore", attrColore);
  // Posto e colore sull'animazione di Cosa faccio, per il secondo tratto
  const attrCosa = new THREE.BufferAttribute(new Float32Array(n * 2), 2);
  const attrColoreCosa = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
  geoBusto.setAttribute("aCosa", attrCosa);
  geoBusto.setAttribute("aColoreCosa", attrColoreCosa);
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
    // Riporta la y dello schermo a quella del vecchio canvas (schermo + fascia), dove i punti svanivano
    uFascia: { value: new THREE.Vector2(1, 0) },
    // Passaggio dal busto alla foto (con la foto pronta, uFlusso = 1): rettangolo della foto
    // (sinistra, alto, larghezza, altezza) in coordinate dello schermo da -1 a 1, misura dei punti arrivati e spegnimento finale
    uFlusso: { value: 0 },
    uFoto: { value: new THREE.Vector4() },
    uDimFoto: { value: 1 },
    uSpegni: { value: 0 },
    // y più alta e più bassa del busto (si stacca dal basso) e misure dello schermo in pixel
    uAltezze: { value: new THREE.Vector2(1, 0) },
    uSchermo: { value: new THREE.Vector2(1, 1) },
    // In px di scroll dall'inizio dell'hero: scroll attuale, scansione e arrivo (inizio, durata)
    // e fine del tratto in cui l'hero resta fermo
    uSceso: { value: 0 },
    uStacco: { value: new THREE.Vector2() },
    uArrivo: { value: new THREE.Vector2() },
    uFermoHero: { value: 0 },
    // Secondo tratto, dalla foto a Cosa faccio (uFlusso2 = 1): scansione e arrivo, fine della sosta di Chi sono,
    // rettangolo dell'animazione, misura dei punti arrivati e spegnimento finale
    uFlusso2: { value: 0 },
    uStacco2: { value: new THREE.Vector2() },
    uArrivo2: { value: new THREE.Vector2() },
    uFermoFoto: { value: 0 },
    uCosa: { value: new THREE.Vector4() },
    uDimCosa: { value: 1 },
    uSpegni2: { value: 0 },
    uDpr: { value: dpr },
  };
  let cimaBusto = -Infinity;
  let fondoBusto = Infinity;
  for (let i = 1; i < n * 3; i += 3) {
    cimaBusto = Math.max(cimaBusto, dati.posizioni[i]);
    fondoBusto = Math.min(fondoBusto, dati.posizioni[i]);
  }
  u.uAltezze.value.set(cimaBusto, fondoBusto);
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

  // Misure: larghezza e altezza dello schermo, altezza della cornice e della fascia sotto
  let w = 0;
  let schermo = 0;
  let h = 0;
  let banda = 0;
  let cima = NaN;

  // Si inquadra una vista alta cornice + 2 fasce (il busto parte dall'inquadratura normale e scende nella fascia)
  // e se ne disegna la parte che in questo momento cade sullo schermo, data la posizione di `stage`
  const inquadra = (top: number) => {
    cima = top;
    camera.setViewOffset(w, h + 2 * banda, 0, banda - top, w, schermo);
    camera.updateProjectionMatrix();
    u.uFascia.value.set(schermo / (h + banda), 1 - (schermo - 2 * top) / (h + banda));
  };

  const resize = () => {
    w = renderer.domElement.clientWidth;
    schermo = renderer.domElement.clientHeight;
    h = cornice.clientHeight || schermo;
    if (!w || !schermo) return;
    banda = Math.max(0, stage.clientHeight - h);
    renderer.setSize(w, schermo, false);
    // Vista alta 4,7 unità sullo schermo, o più larga se è stretto
    const dist = Math.max(2.35 / TAN15, 1.7 / (TAN15 * (w / h)));
    const hVirtuale = h + 2 * banda;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan((TAN15 * hVirtuale) / h));
    camera.aspect = w / hVirtuale;
    camera.position.set(0, -0.15, dist);
    camera.lookAt(TARGET);
    inquadra(stage.getBoundingClientRect().top);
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
    ndc.set((e.clientX / w) * 2 - 1, -(e.clientY / schermo) * 2 + 1);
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

  // Primo tratto: la scansione smonta il busto dalle spalle ai capelli e i punti compongono la foto dalla testa ai piedi
  // mentre Chi sono è ferma; poi compare la foto vera. Secondo tratto: verso la fine della sosta la stessa scansione
  // smonta la foto e i punti compongono, dall'alto in basso, la prima animazione di Cosa faccio
  let fotoPronta = false;
  let cosaPronta = false;
  let arrivate = false;
  let completa = false;
  let completaOra = 0;
  let ultimaRivela = -1;
  let leggiCosa: (() => boolean) | null = null;
  let chiuso = false;
  const sosta = foto?.closest<HTMLElement>("[data-sosta]") ?? null;
  const traccia = cosa?.closest<HTMLElement>("[data-traccia-cosa]") ?? null;
  const vola = (img: HTMLImageElement, sceso: number, altezzaHero: number) => {
    const griglia = sosta?.firstElementChild;
    const r = img.getBoundingClientRect();
    if (!r.height || !sosta || !griglia) return;
    // Misure in px di scroll: la griglia è sticky, quindi la posizione nella pagina si prende dal contenitore
    const g = griglia.getBoundingClientRect();
    const s = sosta.getBoundingClientRect();
    const fotoPagina = s.top + sceso + r.top - g.top;
    const inizioSosta = s.top + sceso - (parseFloat(getComputedStyle(griglia).top) || 0);
    const fineSosta = inizioSosta + s.height - g.height;
    const arrivo = fotoPagina - 0.85 * schermo;
    const durata = Math.max(1, inizioSosta + 0.62 * schermo - arrivo);
    const q = (sceso - arrivo) / durata;
    u.uSceso.value = sceso;
    u.uStacco.value.set(0.11 * altezzaHero, 0.36 * altezzaHero);
    u.uArrivo.value.set(arrivo, durata);
    u.uFermoHero.value = altezzaHero - stage.clientHeight;
    u.uFoto.value.set((r.left / w) * 2 - 1, 1 - (r.top / schermo) * 2, (r.width / w) * 2, (r.height / schermo) * 2);
    u.uDimFoto.value = 2.2 * Math.sqrt((r.width * r.height) / n) * dpr;
    u.uSchermo.value.set(w, schermo);
    u.uSpegni.value = sm(1, 1.08, q);
    img.style.opacity = String(sm(0.96, 1.04, q));

    if (!cosaPronta || !cosa || !traccia) return;
    const mobile = w < MOBILE;
    // Dopo un tratto con la foto completa, la foto vera sparisce sotto la linea della scansione (dalle spalle ai capelli).
    // Su mobile la sosta è più corta: la linea parte poco dopo che la foto si è composta
    const stacco2 = inizioSosta + (mobile ? 0.7 : 1.3) * schermo;
    const lungo2 = 0.45 * schermo;
    const smontata = Math.min(1, Math.max(0, (sceso - stacco2) / lungo2));
    img.style.clipPath = smontata > 0 ? `inset(0 0 ${smontata * 100}% 0)` : "";
    // Il palco di Cosa faccio è sticky nella sua traccia: l'animazione è al suo posto quando la traccia arriva in cima
    const b = cosa.getBoundingClientRect();
    const tr = traccia.getBoundingClientRect();
    const palco = Math.min(Math.max(tr.top, 0), tr.top + tr.height - schermo);
    const tracciaPagina = tr.top + sceso;
    // Da qui (in px di scroll: l'hero parte da 0) Cosa faccio porta la pagina da sola fino al suo primo servizio.
    // Su mobile oltre la foto si scorre liberi: si parte quando la sezione è al 40% dello schermo
    const fermata = String(Math.round(mobile ? tracciaPagina - 0.4 * schermo : stacco2));
    if (cosa.dataset.fermataFoto !== fermata) cosa.dataset.fermataFoto = fermata;
    const arrivo2 = tracciaPagina + b.top - palco - 0.85 * schermo;
    const durata2 = Math.max(1, tracciaPagina + 0.4 * schermo - arrivo2);
    const q2 = (sceso - arrivo2) / durata2;
    u.uStacco2.value.set(stacco2, lungo2);
    u.uArrivo2.value.set(arrivo2, durata2);
    u.uFermoFoto.value = fineSosta;
    u.uCosa.value.set((b.left / w) * 2 - 1, 1 - (b.top / schermo) * 2, (b.width / w) * 2, (b.height / schermo) * 2);
    u.uDimCosa.value = 2 * dpr;
    // L'animazione vera si scopre dall'alto poco dopo il passaggio dei punti, che lì si sciolgono (--rivela da 0 a 1).
    // La riga v atterra con q2 tra 0.95v e 0.95v + 0.05
    const rivela = Math.min(1, Math.max(0, (q2 - 0.09) / 0.95));
    if (rivela !== ultimaRivela) {
      ultimaRivela = rivela;
      cosa.style.setProperty("--rivela", String(rivela));
      // Finché non è scoperta tutta resta ferma nella posa disegnata dai punti
      cosa.dataset.comparsa = rivela < 1 ? "1" : "0";
    }
    // Appena inizia a scoprirsi, Cosa faccio mostra l'animazione vera (e la nasconde se si torna su)
    if (rivela > 0 !== arrivate) {
      arrivate = !arrivate;
      cosa.dataset.arrivate = arrivate ? "1" : "0";
      cosa.dispatchEvent(new Event("particelle"));
    }
    // Scoperta tutta: i punti rimasti svaniscono da soli anche se non si scorre più.
    // Tornando su l'animazione si è mossa: i punti rileggono la posa in cui si ferma
    if (rivela >= 1 !== completa) {
      completa = !completa;
      completaOra = t;
      if (!completa) leggiCosa?.();
    }
    u.uSpegni2.value = Math.max(sm(1, 1.08, q2), completa ? sm(0.2, 0.8, t - completaOra) : 0);
  };
  if (foto?.dataset.fotoBusto && sosta && !ridotto) {
    puntiDallaFoto(foto.dataset.fotoBusto, dati.posizioni, n)
      .then((punti) => {
        if (!punti) return;
        (attrPosto.array as Float32Array).set(punti.posto);
        (attrColore.array as Float32Array).set(punti.colore);
        attrPosto.needsUpdate = true;
        attrColore.needsUpdate = true;
        fotoPronta = true;
        u.uFlusso.value = 1;
        sosta.dataset.sosta = "on";
        if (!cosa || !traccia) return;
        // I punti prendono la posa che l'animazione ha in questo momento
        leggiCosa = () => {
          const meta = puntiDaAnimazione(cosa, punti.posto, n);
          if (!meta) return false;
          (attrCosa.array as Float32Array).set(meta.arrivo);
          (attrColoreCosa.array as Float32Array).set(meta.colore);
          attrCosa.needsUpdate = true;
          attrColoreCosa.needsUpdate = true;
          return true;
        };
        // Cosa faccio fa ripartire la sua animazione e avvisa quando si può leggere; senza risposta il secondo tratto non c'è
        const onPronte = () => {
          if (chiuso || !leggiCosa?.()) return;
          cosaPronta = true;
          u.uFlusso2.value = 1;
          cosa.dataset.particelle = "on";
        };
        cosa.addEventListener("particelle-pronte", onPronte, { once: true });
        cosa.dispatchEvent(new Event("particelle-campiona"));
      })
      .catch((err) => console.error(err));
  }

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
    // Con la foto pronta il busto non si scioglie né svanisce: si stacca e va a comporre la foto
    u.uDissolve.value = fotoPronta ? 0 : dissolve;
    u.uFine.value = fotoPronta ? 0 : fine;
    uLuce.uOn.value = luceOn * (1 - dissolve);
    onProgresso(p);

    const top = stage.getBoundingClientRect().top;
    if (top !== cima) inquadra(top);
    if (fotoPronta && foto) vola(foto, -r.top, r.height);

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

    // Con l'animazione di Cosa faccio composta non resta nulla da disegnare
    if (u.uSpegni2.value >= 1) renderer.clear();
    else renderer.render(scene, camera);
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
    // Il canvas è fisso: senza pulirlo resterebbe sopra le altre sezioni l'ultimo fotogramma
    renderer.clear();
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(stage);
  resizeObserver.observe(renderer.domElement);
  // Disegna solo mentre si vede l'hero, Chi sono (con la sua sosta) o Cosa faccio
  const visibili = new Set<Element>();
  const viewObserver = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) visibili.add(e.target);
      else visibili.delete(e.target);
    }
    if (visibili.size) avvia();
    else ferma();
  });
  for (const el of [stage, sosta ?? foto, traccia]) if (el) viewObserver.observe(el);

  return {
    dispose() {
      chiuso = true;
      ferma();
      if (foto) {
        foto.style.opacity = "";
        foto.style.clipPath = "";
      }
      if (sosta) sosta.dataset.sosta = "off";
      if (cosa) {
        delete cosa.dataset.particelle;
        delete cosa.dataset.arrivate;
        delete cosa.dataset.comparsa;
        delete cosa.dataset.fermataFoto;
        cosa.style.removeProperty("--rivela");
        cosa.dispatchEvent(new Event("particelle"));
      }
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

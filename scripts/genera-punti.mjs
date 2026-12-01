// Trasforma il modello 3D nei 66.000 punti del busto: npm run punti
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import { MeshBVH } from "three-mesh-bvh";

const MODELLO = {
  file: "modelli/piero.glb",
  // Altezza del modello nella scena e quota della sua cima (la vista è alta 4,7 unità)
  altezzaMondo: 5.32,
  cimaMondo: 1.75,
  // Visiera in unità del modello (alto 1,9), calibrata a mano: null = ricavata dal profilo del viso.
  // inclinazione in gradi: come la linea degli occhi del modello; il lato sinistro dello schermo scende, la cerniera destra resta ferma
  visiera: { centroX: -0.085, centroY: 0.6, scala: 1.0, inclinazione: 6 },
  // Dove le aste si appoggiano alle orecchie: x dal centro del viso, y e z in unità del modello.
  // L'orecchio a sinistra dello schermo è più basso e più indietro: ha il suo punto, misurato sul modello
  orecchio: { x: 0.26, y: 0.52, z: -0.096, sinistra: { y: 0.49, z: -0.112 } },
};
const USCITA = "public/punti/busto.bin";
const TOTALE = 66000;
// Stessa numerazione del prompt (2 erano le foglie, qui assenti)
const PARTE = { busto: 1, montatura: 3, lente: 4 };

// Numeri casuali con seme fisso: a parità di modello il risultato è sempre identico
let seme = 7;
const rand = () => {
  seme = (seme + 0x6d2b79f5) | 0;
  let t = Math.imul(seme ^ (seme >>> 15), 1 | seme);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

function caricaGeometria(file) {
  const buf = readFileSync(file);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  return new Promise((resolve, reject) => {
    new GLTFLoader().parse(ab, "", (gltf) => {
      gltf.scene.updateMatrixWorld(true);
      let mesh = null;
      gltf.scene.traverse((o) => {
        if (!mesh && o.isMesh) mesh = o;
      });
      if (!mesh) return reject(new Error("Nessuna mesh nel modello"));
      const geo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
      if (!geo.attributes.normal) geo.computeVertexNormals();
      resolve(geo);
    }, reject);
  });
}

// Porta il modello alle unità del prompt: alto 1,9 (y da -0,95 a 0,95), centrato in x e z
function normalizza(geo) {
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox;
  const scala = 1.9 / (max.y - min.y);
  geo.translate(-(min.x + max.x) / 2, -(min.y + max.y) / 2, -(min.z + max.z) / 2);
  geo.scale(scala, scala, scala);
}

// Scarta i triangoli interni (es. la cavità della bocca): tra i punti trasparenti si vedrebbero.
// Un triangolo è esterno se almeno uno dei raggi lanciati dalla sua faccia esce senza colpire nulla
function rimuoviInterni(geo) {
  if (!geo.index) geo.setIndex([...Array(geo.attributes.position.count).keys()]);
  const bvh = new MeshBVH(geo);
  const idx = geo.index.array;
  const p = geo.attributes.position;
  const [a, b, c, n, tmp, origine, t1, t2, dir] = Array.from({ length: 9 }, () => new THREE.Vector3());
  const ray = new THREE.Ray();
  const cos = Math.cos(0.6);
  const sin = Math.sin(0.6);
  const tenuti = [];
  for (let i = 0; i < idx.length; i += 3) {
    a.fromBufferAttribute(p, idx[i]);
    b.fromBufferAttribute(p, idx[i + 1]);
    c.fromBufferAttribute(p, idx[i + 2]);
    n.subVectors(c, b).cross(tmp.subVectors(a, b)).normalize();
    origine.addVectors(a, b).add(c).divideScalar(3).addScaledVector(n, 1e-4);
    t1.crossVectors(n, Math.abs(n.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).normalize();
    t2.crossVectors(n, t1);
    const direzioni = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
    const esce = direzioni.some(([u, v]) => {
      dir.copy(n).multiplyScalar(u || v ? cos : 1).addScaledVector(t1, u * sin).addScaledVector(t2, v * sin).normalize();
      ray.set(origine, dir);
      return !bvh.raycastFirst(ray, THREE.DoubleSide, 1e-4);
    });
    if (esce) tenuti.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  const scartati = idx.length / 3 - tenuti.length / 3;
  geo.setIndex(tenuti);
  return scartati;
}

function campiona(geo, n) {
  const sampler = new MeshSurfaceSampler(new THREE.Mesh(geo)).setRandomGenerator(rand).build();
  const pos = new Float32Array(n * 3);
  const nor = new Float32Array(n * 3);
  const p = new THREE.Vector3();
  const q = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    sampler.sample(p, q);
    pos.set([p.x, p.y, p.z], i * 3);
    nor.set([q.x, q.y, q.z], i * 3);
  }
  return { pos, nor, n };
}

const chiave = (ix, iy, iz) => (ix + 512) * 1048576 + (iy + 512) * 1024 + (iz + 512);

// Densità uniforme: tetto di candidati per voxel, così i capelli non si prendono tutti i punti
function diradaBusto(c, servono) {
  const VOXEL = 0.022;
  const voxel = new Float64Array(c.n);
  const conta = new Map();
  for (let i = 0; i < c.n; i++) {
    const k = chiave(
      Math.floor(c.pos[i * 3] / VOXEL),
      Math.floor(c.pos[i * 3 + 1] / VOXEL),
      Math.floor(c.pos[i * 3 + 2] / VOXEL),
    );
    voxel[i] = k;
    conta.set(k, (conta.get(k) ?? 0) + 1);
  }
  const obiettivo = 1.8 * servono;
  const somma = (cap) => {
    let s = 0;
    for (const v of conta.values()) s += Math.min(v, cap);
    return s;
  };
  let lo = 1;
  let hi = 1;
  for (const v of conta.values()) hi = Math.max(hi, v);
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (somma(mid) >= obiettivo) hi = mid;
    else lo = mid + 1;
  }
  const presi = new Map();
  const pool = [];
  for (let i = 0; i < c.n; i++) {
    const k = voxel[i];
    const v = presi.get(k) ?? 0;
    if (v < lo) {
      presi.set(k, v + 1);
      pool.push(i);
    }
  }
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  if (pool.length < servono) console.warn(`Attenzione: solo ${pool.length} candidati per ${servono} punti`);
  return { indici: pool.slice(0, servono), cap: lo };
}

// Naso: il punto più avanzato nella metà alta (il viso può non essere centrato).
// Occhi: la sella del naso, o 0,12 sopra la punta se il profilo non ne ha una
function trovaViso(c) {
  let naso = -1;
  for (let i = 0; i < c.n; i++) {
    if (c.pos[i * 3 + 1] < 0 || Math.abs(c.pos[i * 3]) > 0.25) continue;
    if (naso < 0 || c.pos[i * 3 + 2] > c.pos[naso * 3 + 2]) naso = i;
  }
  const centroX = c.pos[naso * 3];
  const nasoY = c.pos[naso * 3 + 1];
  const nasoZ = c.pos[naso * 3 + 2];
  const PASSO = 0.005;
  const profilo = new Map();
  for (let i = 0; i < c.n; i++) {
    if (Math.abs(c.pos[i * 3] - centroX) > 0.015 || c.nor[i * 3 + 2] < 0.3) continue;
    const b = Math.round(c.pos[i * 3 + 1] / PASSO);
    profilo.set(b, Math.max(profilo.get(b) ?? -Infinity, c.pos[i * 3 + 2]));
  }
  const inizio = Math.round(nasoY / PASSO);
  const fine = inizio + Math.round(0.2 / PASSO);
  let sella = inizio;
  for (let b = inizio + 1; b <= fine; b++) {
    if ((profilo.get(b) ?? Infinity) < (profilo.get(sella) ?? Infinity)) sella = b;
  }
  return { centroX, nasoY, nasoZ, occhiY: sella < fine ? sella * PASSO : nasoY + 0.12 };
}

// Mezza larghezza del viso frontale all'altezza degli occhi (esclude le orecchie)
function larghezzaViso(c, centroX, occhiY, nasoZ) {
  const xs = [];
  for (let i = 0; i < c.n; i++) {
    const y = c.pos[i * 3 + 1];
    if (Math.abs(y - occhiY) > 0.02 || c.nor[i * 3 + 2] < 0.35 || c.pos[i * 3 + 2] < nasoZ - 0.3) continue;
    xs.push(Math.abs(c.pos[i * 3] - centroX));
  }
  xs.sort((a, b) => a - b);
  return xs[Math.floor(xs.length * 0.95)] ?? 0.235;
}

// Visiera avvolgente: valori del prompt, scalati (s) e centrati sulla linea degli occhi
function creaVisiera(c, centroX, centroY, s, orecchio, inclinazione) {
  const Y = (ySpec) => centroY + (ySpec - 0.33) * s;
  const W = 0.215 * s;
  const CL = 0.028 * s;
  const top = (x) => Y(0.378) - 0.022 * s * (x / W) ** 2;
  const basso = (x) => Y(0.282) + 0.032 * s * Math.exp(-((x / (0.034 * s)) ** 2)) + 0.026 * s * (x / W) ** 4;

  const CELLA = 0.01 * s;
  const mappa = new Map();
  for (let i = 0; i < c.n; i++) {
    const x = c.pos[i * 3] - centroX;
    const y = c.pos[i * 3 + 1];
    if (c.nor[i * 3 + 2] < 0.2 || Math.abs(x) > 0.32 * s || y < Y(0.2) || y > Y(0.45)) continue;
    const k = chiave(Math.floor(x / CELLA), Math.floor(y / CELLA), 0);
    mappa.set(k, Math.max(mappa.get(k) ?? -Infinity, c.pos[i * 3 + 2]));
  }
  const viso = (x, y) => {
    const ix = Math.floor(x / CELLA);
    const iy = Math.floor(y / CELLA);
    let m = -Infinity;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) m = Math.max(m, mappa.get(chiave(ix + dx, iy + dy, 0)) ?? -Infinity);
    return m;
  };

  let fronte = -Infinity;
  for (let x = -0.06 * s; x <= 0.06 * s; x += CELLA) for (let y = Y(0.3); y <= Y(0.36); y += CELLA) fronte = Math.max(fronte, viso(x, y));
  fronte += CL;

  let avvolgi = Infinity;
  for (let x = -W; x <= W; x += 0.01 * s) {
    if (Math.abs(x) < 0.05 * s) continue;
    let serve = -Infinity;
    for (let y = basso(x); y <= top(x); y += CELLA) serve = Math.max(serve, viso(x, y));
    if (serve === -Infinity) continue;
    avvolgi = Math.min(avvolgi, (fronte - serve - 0.7 * CL) / (x * x));
  }
  if (!Number.isFinite(avvolgi) || avvolgi <= 0 || !Number.isFinite(fronte)) avvolgi = 2.4 / s;

  const lente = (x) => fronte - avvolgi * x * x;
  // Lente e montatura ruotano nel piano del viso attorno alla cerniera destra
  const a = (inclinazione * Math.PI) / 180;
  const perno = [W, top(W) - 0.4 * (top(W) - basso(W))];
  const ruota = (x, y) => [
    perno[0] + (x - perno[0]) * Math.cos(a) - (y - perno[1]) * Math.sin(a),
    perno[1] + (x - perno[0]) * Math.sin(a) + (y - perno[1]) * Math.cos(a),
  ];
  // Dove scende la lente si sposta un po' in avanti: più in basso la guancia sporge
  const avanti = (y, ry) => Math.max(0, y - ry) * 0.3;
  const punti = [];
  const J = 0.0015 * s;
  const jit = () => (rand() * 2 - 1) * J;
  // Le aste passano gira = false: vanno dalla cerniera già ruotata all'orecchio, che resta dov'è
  const add = (x, y, z, parte, gira = true) => {
    const nx = 2 * avvolgi * x;
    const l = Math.hypot(nx, 1);
    const [rx, ry] = gira ? ruota(x, y) : [x, y];
    const ga = gira ? a : 0;
    punti.push({ p: [rx + centroX + jit(), ry + jit(), z + avanti(y, ry) + jit()], n: [(nx / l) * Math.cos(ga), (nx / l) * Math.sin(ga), 1 / l], parte });
  };
  const ux = () => (rand() * 2 - 1) * W;

  for (let i = 0; i < 950; i++) {
    const x = ux();
    add(x, top(x) - rand() ** 2 * 0.016 * s, lente(x) + 0.004 * s, PARTE.montatura);
  }
  for (let i = 0; i < 380; i++) {
    const x = ux();
    add(x, basso(x), lente(x) + 0.002 * s, PARTE.montatura);
  }
  for (const lato of [-1, 1]) {
    const x = lato * W;
    for (let i = 0; i < 70; i++) add(x, basso(x) + rand() * (top(x) - basso(x)), lente(x), PARTE.montatura);
    // Asta: dalla cerniera alla radice dell'orecchio, poi il gancio che scende dietro
    const cy = top(x) - 0.4 * (top(x) - basso(x));
    const [hx, hy] = ruota(x, cy);
    const cz = lente(x) + avanti(cy, hy);
    const { y: oy, z: oz } = lato < 0 ? orecchio.sinistra : orecchio;
    for (let i = 0; i < 110; i++) {
      const t = rand();
      const ax = hx + (lato * orecchio.x - hx) * t + lato * 0.011 * s * Math.sin(Math.PI * t);
      add(ax, hy + (oy - hy) * t, cz + (oz - cz) * t, PARTE.montatura, false);
    }
    for (let i = 0; i < 40; i++) {
      const t = rand();
      const g = (t * Math.PI) / 2;
      add(lato * (orecchio.x - 0.011 * s * t), oy - 0.064 * s * (1 - Math.cos(g)), oz - 0.043 * s * Math.sin(g), PARTE.montatura, false);
    }
  }
  for (let i = 0; i < 1500; i++) {
    const x = ux();
    add(x, basso(x) + rand() * (top(x) - basso(x)), lente(x), PARTE.lente);
  }
  return { punti, fronte, avvolgi };
}

// Rilievo (sporge o è in una piega) e sottigliezza (ciocche e punte) dai candidati vicini
function calcolaOmbre(c, pos, nor) {
  const R = 0.03;
  const meta = Math.floor(c.n / 2);
  const griglia = new Map();
  for (let i = 0; i < meta; i++) {
    const k = chiave(Math.floor(c.pos[i * 3] / R), Math.floor(c.pos[i * 3 + 1] / R), Math.floor(c.pos[i * 3 + 2] / R));
    let lista = griglia.get(k);
    if (!lista) griglia.set(k, (lista = []));
    lista.push(i);
  }
  const n = pos.length / 3;
  const rilievo = new Float32Array(n);
  const vicini = new Float32Array(n);
  for (let d = 0; d < n; d++) {
    const x = pos[d * 3];
    const y = pos[d * 3 + 1];
    const z = pos[d * 3 + 2];
    const ix = Math.floor(x / R);
    const iy = Math.floor(y / R);
    const iz = Math.floor(z / R);
    let sx = 0;
    let sy = 0;
    let sz = 0;
    let cnt = 0;
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        for (let e = -1; e <= 1; e++) {
          const lista = griglia.get(chiave(ix + a, iy + b, iz + e));
          if (!lista) continue;
          for (const i of lista) {
            const ox = c.pos[i * 3] - x;
            const oy = c.pos[i * 3 + 1] - y;
            const oz = c.pos[i * 3 + 2] - z;
            const d2 = ox * ox + oy * oy + oz * oz;
            if (d2 > R * R || d2 < 1e-12) continue;
            sx += ox;
            sy += oy;
            sz += oz;
            cnt++;
          }
        }
    vicini[d] = cnt;
    rilievo[d] = cnt ? -((sx * nor[d * 3] + sy * nor[d * 3 + 1] + sz * nor[d * 3 + 2]) / cnt) / R : 0;
  }
  const abs = Array.from(rilievo, Math.abs).sort((a, b) => a - b);
  const p90 = abs[Math.floor(n * 0.9)] || 1;
  const mediana = Array.from(vicini).sort((a, b) => a - b)[Math.floor(n / 2)] || 1;
  const sottile = new Float32Array(n);
  for (let d = 0; d < n; d++) {
    rilievo[d] = Math.max(-1, Math.min(1, rilievo[d] / p90));
    sottile[d] = Math.max(0, Math.min(1, 1 - vicini[d] / (0.55 * mediana)));
  }
  return { rilievo, sottile };
}

// Formato: [uint32 lunghezza intestazione][JSON][Uint16 pos x3][Int8 normali x3][Int8 rilievo][Uint8 sottile][Uint8 parte]
function scrivi(file, pos, nor, ombre, parti, glint) {
  const n = parti.length;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < n * 3; i++) {
    min[i % 3] = Math.min(min[i % 3], pos[i]);
    max[i % 3] = Math.max(max[i % 3], pos[i]);
  }
  const json = Buffer.from(JSON.stringify({ versione: 1, conteggio: n, min, max, glint }));
  const testa = Math.ceil(json.length / 4) * 4;
  const q = new Uint16Array(n * 3);
  for (let i = 0; i < n * 3; i++) q[i] = Math.round(((pos[i] - min[i % 3]) / (max[i % 3] - min[i % 3] || 1)) * 65535);
  const nq = Int8Array.from(nor, (v) => Math.round(v * 127));
  const rq = Int8Array.from(ombre.rilievo, (v) => Math.round(v * 127));
  const sq = Uint8Array.from(ombre.sottile, (v) => Math.round(v * 255));
  const lunghezza = new Uint32Array([testa]);
  const pad = Buffer.alloc(testa - json.length, 0x20);
  const out = Buffer.concat([
    Buffer.from(lunghezza.buffer),
    json,
    pad,
    Buffer.from(q.buffer),
    Buffer.from(nq.buffer),
    Buffer.from(rq.buffer),
    Buffer.from(sq.buffer),
    Buffer.from(parti.buffer),
  ]);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, out);
  return out.length;
}

const t0 = performance.now();
const geo = await caricaGeometria(MODELLO.file);
normalizza(geo);
const interni = rimuoviInterni(geo);
const c = campiona(geo, TOTALE * 5);

const viso = trovaViso(c);
const centroX = MODELLO.visiera.centroX ?? viso.centroX;
const centroY = MODELLO.visiera.centroY ?? viso.occhiY;
const s = MODELLO.visiera.scala ?? larghezzaViso(c, centroX, centroY, viso.nasoZ) / 0.235;
const visiera = creaVisiera(c, centroX, centroY, s, MODELLO.orecchio, MODELLO.visiera.inclinazione ?? 0);

const { indici, cap } = diradaBusto(c, TOTALE - visiera.punti.length);

const n = TOTALE;
const pos = new Float32Array(n * 3);
const nor = new Float32Array(n * 3);
const parti = new Uint8Array(n);
visiera.punti.forEach((v, i) => {
  pos.set(v.p, i * 3);
  nor.set(v.n, i * 3);
  parti[i] = v.parte;
});
indici.forEach((ci, j) => {
  const i = visiera.punti.length + j;
  pos.set(c.pos.subarray(ci * 3, ci * 3 + 3), i * 3);
  nor.set(c.nor.subarray(ci * 3, ci * 3 + 3), i * 3);
  parti[i] = PARTE.busto;
});

const ombre = calcolaOmbre(c, pos, nor);

// Unità del modello -> scena, con il viso al centro dello schermo
const k = MODELLO.altezzaMondo / 1.9;
const off = MODELLO.cimaMondo - 0.95 * k;
for (let i = 0; i < n; i++) {
  pos[i * 3] = (pos[i * 3] - centroX) * k;
  pos[i * 3 + 1] = pos[i * 3 + 1] * k + off;
  pos[i * 3 + 2] *= k;
}
let gx0 = Infinity;
let gx1 = -Infinity;
for (let i = 0; i < n; i++) {
  if (parti[i] === PARTE.busto) continue;
  gx0 = Math.min(gx0, pos[i * 3]);
  gx1 = Math.max(gx1, pos[i * 3]);
}

const byte = scrivi(USCITA, pos, nor, ombre, parti, [gx0, gx1]);
const conta = (p) => parti.filter((v) => v === p).length;
console.log(`Punti: ${n} (busto ${conta(PARTE.busto)}, montatura ${conta(PARTE.montatura)}, lente ${conta(PARTE.lente)})`);
console.log(`Triangoli interni scartati: ${interni}`);
console.log(`Viso x=${centroX.toFixed(3)}, occhi y=${centroY.toFixed(3)} (rilevati: naso x=${viso.centroX.toFixed(3)} y=${viso.nasoY.toFixed(3)}, occhi y=${viso.occhiY.toFixed(3)}), scala visiera ${s.toFixed(2)}, avvolgimento ${visiera.avvolgi.toFixed(2)}, tetto voxel ${cap}`);
console.log(`File: ${USCITA} (${(byte / 1024).toFixed(0)} KB) in ${((performance.now() - t0) / 1000).toFixed(1)} s`);

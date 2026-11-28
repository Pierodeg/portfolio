// Legge public/punti/busto.bin, scritto da scripts/genera-punti.mjs
export type DatiPunti = {
  conteggio: number;
  posizioni: Float32Array;
  normali: Float32Array;
  /** Rilievo (-1..1) e sottigliezza (0..1) per punto */
  ombre: Float32Array;
  /** 1 busto, 3 montatura, 4 lente */
  parti: Float32Array;
  /** x minima e massima della visiera: limiti del riflesso */
  glint: [number, number];
};

export function decodificaPunti(buf: ArrayBuffer): DatiPunti {
  const lunghezza = new DataView(buf).getUint32(0, true);
  const testa = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, lunghezza)));
  const n: number = testa.conteggio;
  const { min, max } = testa as { min: number[]; max: number[] };

  let o = 4 + lunghezza;
  const q = new Uint16Array(buf, o, n * 3);
  o += n * 6;
  const nq = new Int8Array(buf, o, n * 3);
  o += n * 3;
  const rq = new Int8Array(buf, o, n);
  o += n;
  const sq = new Uint8Array(buf, o, n);
  o += n;
  const pq = new Uint8Array(buf, o, n);

  const posizioni = new Float32Array(n * 3);
  const normali = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) {
    const a = i % 3;
    posizioni[i] = min[a] + (q[i] / 65535) * (max[a] - min[a]);
    normali[i] = nq[i] / 127;
  }
  const ombre = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    ombre[i * 2] = rq[i] / 127;
    ombre[i * 2 + 1] = sq[i] / 255;
  }

  return { conteggio: n, posizioni, normali, ombre, parti: Float32Array.from(pq), glint: testa.glint };
}

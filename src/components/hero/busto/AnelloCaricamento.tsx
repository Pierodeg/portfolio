type Props = {
  progresso: number;
  errore: boolean;
  testi: { aria: string; errore: string; erroreDettaglio: string };
};

// 96 punti su un cerchio di raggio 92, dalle ore 12 in senso orario
const PUNTI = Array.from({ length: 96 }, (_, i) => {
  const a = (i / 96) * Math.PI * 2 - Math.PI / 2;
  return [Math.round(92 * Math.cos(a) * 100) / 100, Math.round(92 * Math.sin(a) * 100) / 100];
});

export default function AnelloCaricamento({ progresso, errore, testi }: Props) {
  const percento = Math.round(progresso * 100);

  return (
    <div
      role="progressbar"
      aria-label={testi.aria}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percento}
      className="pointer-events-none absolute inset-0 transition-opacity delay-150 duration-500 group-data-[fase=pronto]:opacity-0 motion-reduce:transition-none"
    >
      <svg
        viewBox="-110 -110 220 220"
        className="absolute top-1/2 left-1/2 h-[220px] w-[220px] -translate-x-1/2 -translate-y-1/2 overflow-visible"
      >
        {PUNTI.map(([cx, cy], i) => {
          const acceso = i / 96 < progresso;
          return (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={acceso ? 2.2 : 1.6}
              className={`transition-[fill] duration-250 ${acceso ? "fill-fg" : "fill-fg/18"}`}
            />
          );
        })}
      </svg>
      {errore && (
        <>
          <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[60%] font-mono text-lg tracking-[0.02em] whitespace-nowrap">
            {testi.errore}
          </span>
          <span className="absolute top-1/2 left-1/2 -translate-x-1/2 translate-y-[26px] font-mono text-[11px] tracking-[0.12em] whitespace-nowrap uppercase opacity-50">
            {testi.erroreDettaglio}
          </span>
        </>
      )}
    </div>
  );
}

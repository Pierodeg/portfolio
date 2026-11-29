import Image from "next/image";
import IntestazioneSezione from "@/components/IntestazioneSezione";
import Reveal from "@/components/Reveal";
import type { sito } from "@/content/sito";
import Esperienza from "./Esperienza";

type Props = { testi: (typeof sito)["sezioni"]["chiSono"] };

/**
 * Foto a sinistra, presentazione ed esperienza a destra; sul telefono la foto sta sopra.
 * La foto è il traguardo dei punti del busto dell'hero (data-foto-busto); sta sopra il loro canvas.
 * Con data-sosta="on" (lo attiva la scena) la griglia resta ferma per un tratto: i punti compongono la foto e poi la riportano via
 */
export default function ChiSono({ testi }: Props) {
  const { foto } = testi;

  return (
    <div data-sosta="off" className="group relative z-[1]">
      <div className="sticky top-24 grid items-center gap-10 md:top-[max(6rem,calc(60svh-15rem))] md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16">
        <Reveal className="mx-auto w-full max-w-72 md:max-w-none">
          <Image
            src={foto.src}
            alt={foto.alt}
            width={foto.larghezza}
            height={foto.altezza}
            sizes="(min-width: 768px) 380px, 288px"
            className="h-auto w-full"
            data-foto-busto={foto.src}
          />
        </Reveal>
        <div>
          <IntestazioneSezione id="chi-sono-title" etichetta={testi.etichetta} titolo={testi.titolo} intro={testi.intro} />
          <Esperienza testi={testi.esperienza} />
        </div>
      </div>
      <div aria-hidden="true" className="h-0 group-data-[sosta=on]:h-[185svh]" />
    </div>
  );
}

import Image from "next/image";
import IntestazioneSezione from "@/components/IntestazioneSezione";
import Reveal from "@/components/Reveal";
import type { sito } from "@/content/sito";

type Props = { testi: (typeof sito)["sezioni"]["chiSono"] };

/** Foto a sinistra e presentazione a destra; sul telefono la foto sta sopra */
export default function ChiSono({ testi }: Props) {
  const { foto } = testi;

  return (
    <div className="grid items-center gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16">
      <Reveal className="mx-auto w-full max-w-72 md:max-w-none">
        <Image
          src={foto.src}
          alt={foto.alt}
          width={foto.larghezza}
          height={foto.altezza}
          sizes="(min-width: 768px) 380px, 288px"
          className="h-auto w-full"
        />
      </Reveal>
      <IntestazioneSezione id="chi-sono-title" etichetta={testi.etichetta} titolo={testi.titolo} intro={testi.intro} />
    </div>
  );
}

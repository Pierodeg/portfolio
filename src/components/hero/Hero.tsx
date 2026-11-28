import Section from "@/components/Section";
import { sito } from "@/content/sito";
import BustoHero from "./busto/BustoHero";

// Una schermata e mezza più la fascia in fondo: per mezza schermata l'hero resta fermo e il busto
// inizia a sciogliersi, poi sale e le particelle scendono nella fascia
export default function Hero() {
  return (
    <Section id="top" tone="dark" className="h-[calc(150svh+var(--banda))]" background={<BustoHero testi={sito.hero} />} />
  );
}

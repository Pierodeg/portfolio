"use client";

import { motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import AvanzamentoBlocchi from "./navbar/AvanzamentoBlocchi";
import IconaMenu from "./navbar/IconaMenu";
import LinkDesktop from "./navbar/LinkDesktop";
import MenuMobile from "./navbar/MenuMobile";
import { EASE, type NavLink } from "./navbar/tipi";
import { useEntrata } from "./navbar/useEntrata";
import { useSezioneAttiva } from "./navbar/useSezioneAttiva";
import TestoCifrato from "./TestoCifrato";
import { useVetroLiquido } from "./vetro/useVetroLiquido";

// Raggio della pillola: metà dell'altezza della barra (56 px più il bordo)
const RAGGIO = 29;

type Props = { nome: string; logo: readonly string[]; links: NavLink[] };

export default function Navbar({ nome, logo, links }: Props) {
  const pathname = usePathname();
  const home = pathname === "/";
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [nellHero, setNellHero] = useState(false);
  const entrata = useEntrata(home);
  const attiva = useSezioneAttiva(links, pathname);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (v) => {
    setScrolled(v > 8);
    // In home sparisce mentre il busto si scioglie e torna quando l'hero è quasi finito
    const hero = document.getElementById("top");
    setNellHero(!!hero && v > 8 && v < hero.offsetHeight - window.innerHeight * 1.1);
  });

  const close = () => setOpen(false);
  const visibile = entrata && !(home && nellHero && !open);
  // In cima alla home la barra è trasparente e larga; scorrendo diventa un riquadro di vetro compatto
  const trasparente = home && !scrolled && !open;
  const barraRef = useRef<HTMLDivElement>(null);
  const vetro = useVetroLiquido(barraRef, RAGGIO, !trasparente);
  const ingresso = {
    initial: { opacity: 0, y: 8 },
    animate: entrata ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 },
    transition: reduce ? { duration: 0 } : { duration: 0.5, delay: 0.25, ease: EASE },
  };

  return (
    <motion.header
      data-tone="dark"
      className={`fixed inset-x-0 top-4 z-50 px-4 ${visibile ? "" : "pointer-events-none"}`}
      initial={{ opacity: 0, y: -24 }}
      animate={visibile ? { opacity: 1, y: 0 } : { opacity: 0, y: -24 }}
      transition={reduce ? { duration: 0 } : { duration: 0.6, ease: EASE }}
    >
      {vetro.filtro}
      {/* Pillola di vetro: su Chrome ed Edge vetro liquido, altrove vetro sfocato. Il raggio resta lo stesso col menu aperto */}
      <div
        ref={barraRef}
        className={`relative mx-auto overflow-hidden border text-fg transition-[max-width,background-color,border-color,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${scrolled ? "max-w-2xl" : "max-w-5xl"} ${trasparente ? "border-transparent bg-transparent" : "border-white/12 bg-[rgb(11_11_16/0.5)] shadow-[inset_0_1px_0_rgb(255_255_255/0.35),inset_0_-1px_0_rgb(255_255_255/0.08),0_16px_34px_-18px_rgb(0_0_0/0.85)] backdrop-blur-xl backdrop-saturate-150"}`}
        style={{ borderRadius: RAGGIO, ...vetro.stile }}
      >
        {/* Vetro liquido: riflesso lucido in alto */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${trasparente ? "opacity-0" : "opacity-100"}`}
          style={{ background: "linear-gradient(180deg, rgb(255 255 255 / 0.12), rgb(255 255 255 / 0.02) 45%, transparent 60%)" }}
        />
        <div className="relative flex h-14 items-center justify-between gap-4 pr-2 pl-5 sm:pr-3">
          <motion.div className="flex items-center gap-4" {...ingresso}>
            <Link href="/#top" onClick={close} aria-label={nome} className="font-display font-bold tracking-[0.04em] whitespace-nowrap uppercase">
              <TestoCifrato parole={logo} intervallo={4500} durata={1400} attivo={entrata} />
            </Link>
          </motion.div>

          {/* Su mobile al centro della barra, da sm accanto al logo */}
          <motion.div className="absolute left-1/2 -translate-x-1/2 sm:static sm:mr-auto sm:translate-x-0" {...ingresso}>
            <AvanzamentoBlocchi />
          </motion.div>

          <LinkDesktop links={links} attiva={attiva} entrata={entrata} />

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="menu-mobile"
            aria-label={open ? "Chiudi menu" : "Apri menu"}
            className="inline-flex h-11 w-11 items-center justify-center text-fg-muted transition-colors hover:text-fg sm:hidden"
          >
            <IconaMenu aperto={open} />
          </button>
        </div>

        <MenuMobile aperto={open} links={links} attiva={attiva} onChiudi={close} />
      </div>
    </motion.header>
  );
}

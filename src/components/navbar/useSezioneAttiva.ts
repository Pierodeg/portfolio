"use client";

import { useEffect, useState } from "react";
import type { NavLink } from "./tipi";

const idDi = (href: string) => href.split("#")[1] ?? "";

// Link della sezione che attraversa la fascia al 35-40% dello schermo
export function useSezioneAttiva(links: NavLink[], pathname: string) {
  const [stato, setStato] = useState<{ pathname: string; href: string | null }>({ pathname, href: null });

  useEffect(() => {
    const visibili = new Set<string>();
    const osservatore = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visibili.add(e.target.id);
          else visibili.delete(e.target.id);
        }
        const trovato = links.find((l) => visibili.has(idDi(l.href)));
        setStato({ pathname, href: trovato?.href ?? null });
      },
      { rootMargin: "-35% 0px -60% 0px" },
    );
    for (const l of links) {
      const el = document.getElementById(idDi(l.href));
      if (el) osservatore.observe(el);
    }
    return () => osservatore.disconnect();
  }, [links, pathname]);

  // Cambiando pagina il valore precedente non vale più
  return stato.pathname === pathname ? stato.href : null;
}

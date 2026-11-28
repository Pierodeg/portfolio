"use client";

import { useEffect, useState } from "react";
import { quandoBustoPronto } from "@/components/hero/busto/segnale";

// In home la navbar entra quando il busto ha finito di comporsi, altrove subito
export function useEntrata(home: boolean) {
  const [entrata, setEntrata] = useState(false);

  useEffect(() => {
    if (entrata) return;
    const mostra = () => setEntrata(true);
    if (!home) {
      const id = requestAnimationFrame(mostra);
      return () => cancelAnimationFrame(id);
    }
    const annulla = quandoBustoPronto(mostra);
    // Sicurezza: se il busto non arriva, la navbar compare comunque
    const timeout = setTimeout(mostra, 6000);
    return () => {
      annulla();
      clearTimeout(timeout);
    };
  }, [home, entrata]);

  return entrata;
}

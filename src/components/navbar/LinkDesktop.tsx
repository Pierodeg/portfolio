"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { EASE, type NavLink } from "./tipi";

type Props = { links: NavLink[]; attiva: string | null; entrata: boolean };

// La pillola viola scivola sotto il link puntato e, a riposo, resta sulla sezione attiva; la scritta rotola
export default function LinkDesktop({ links, attiva, entrata }: Props) {
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<string | null>(null);
  const bersaglio = hover ?? attiva;

  return (
    <nav aria-label="Navigazione principale" className="hidden items-center text-sm sm:flex" onMouseLeave={() => setHover(null)}>
      {links.map((link, i) => (
        <motion.div
          key={link.href}
          initial={{ opacity: 0, y: 8 }}
          animate={entrata ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
          transition={reduce ? { duration: 0 } : { duration: 0.5, delay: 0.32 + i * 0.07, ease: EASE }}
        >
          <Link
            href={link.href}
            onMouseEnter={() => setHover(link.href)}
            onFocus={() => setHover(link.href)}
            onBlur={() => setHover(null)}
            aria-current={attiva === link.href ? "location" : undefined}
            className={`group relative isolate block px-3.5 py-2 font-display text-[13px] tracking-[0.06em] whitespace-nowrap uppercase transition-colors duration-300 ${bersaglio === link.href ? "text-fg" : "text-fg-muted"}`}
          >
            {bersaglio === link.href && (
              <motion.span
                layoutId="pillola-nav"
                aria-hidden="true"
                className="absolute inset-0 -z-10 rounded-full bg-accent/20"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={reduce ? { duration: 0 } : { duration: 0.35, ease: EASE }}
              />
            )}
            {/* Testo che rotola: la scritta sale e da sotto arriva la sua copia */}
            <span className="block overflow-hidden">
              <span className="relative block transition-transform duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:-translate-y-full motion-safe:group-focus-visible:-translate-y-full">
                {link.label}
                <span aria-hidden="true" className="absolute top-full left-0">
                  {link.label}
                </span>
              </span>
            </span>
          </Link>
        </motion.div>
      ))}
    </nav>
  );
}

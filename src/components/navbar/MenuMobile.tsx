"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { EASE, type NavLink } from "./tipi";

type Props = { aperto: boolean; links: NavLink[]; attiva: string | null; onChiudi: () => void };

export default function MenuMobile({ aperto, links, attiva, onChiudi }: Props) {
  const reduce = useReducedMotion();

  return (
    <AnimatePresence initial={false}>
      {aperto && (
        <motion.nav
          id="menu-mobile"
          aria-label="Navigazione principale"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 34 }}
          className="overflow-hidden sm:hidden"
        >
          <div className="flex flex-col border-t border-line px-3 py-2">
            {links.map((link, i) => (
              <motion.div
                key={link.href}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={reduce ? { duration: 0 } : { duration: 0.3, delay: 0.06 + i * 0.05, ease: EASE }}
              >
                <Link
                  href={link.href}
                  onClick={onChiudi}
                  aria-current={attiva === link.href ? "location" : undefined}
                  className={`flex items-center justify-between px-2 py-3 font-display tracking-[0.06em] uppercase transition-colors ${attiva === link.href ? "text-fg" : "text-fg-muted hover:text-fg"}`}
                >
                  {link.label}
                  {attiva === link.href && <span aria-hidden="true" className="h-1.5 w-1.5 bg-accent" />}
                </Link>
              </motion.div>
            ))}
          </div>
        </motion.nav>
      )}
    </AnimatePresence>
  );
}

"use client";

import { motion, useReducedMotion } from "motion/react";
import { EASE } from "./tipi";

// Due linee che ruotano fino a formare una X
export default function IconaMenu({ aperto }: { aperto: boolean }) {
  const reduce = useReducedMotion();
  const transition = reduce ? { duration: 0 } : { duration: 0.35, ease: EASE };

  return (
    <span aria-hidden="true" className="relative block h-3 w-[18px]">
      <motion.span
        className="absolute top-0 left-0 h-[1.5px] w-full bg-current"
        animate={aperto ? { y: 5.25, rotate: 45 } : { y: 0, rotate: 0 }}
        transition={transition}
      />
      <motion.span
        className="absolute bottom-0 left-0 h-[1.5px] w-full bg-current"
        animate={aperto ? { y: -5.25, rotate: -45 } : { y: 0, rotate: 0 }}
        transition={transition}
      />
    </span>
  );
}

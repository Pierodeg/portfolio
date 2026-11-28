"use client";

import Link from "next/link";
import { motion, useReducedMotion, useSpring, useTransform } from "motion/react";
import type { PointerEvent, ReactNode } from "react";

type Props = {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary";
};

const spring = { stiffness: 220, damping: 16, mass: 0.4 };

const variants = {
  primary: "bg-fg text-surface hover:bg-accent",
  secondary: "border border-line text-fg hover:border-fg-muted",
};

export default function MagneticButton({ href, children, variant = "primary" }: Props) {
  const reduce = useReducedMotion();
  const x = useSpring(0, spring);
  const y = useSpring(0, spring);
  const labelX = useTransform(x, (v) => v * 0.4);
  const labelY = useTransform(y, (v) => v * 0.4);

  const onMove = (e: PointerEvent<HTMLSpanElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * 0.35);
    y.set((e.clientY - (r.top + r.height / 2)) * 0.35);
  };
  const reset = () => {
    x.set(0);
    y.set(0);
  };

  // Squadrato, testo in mono maiuscolo
  const className = `inline-flex h-12 items-center px-5 font-mono text-xs tracking-[0.12em] uppercase transition-colors ${variants[variant]}`;
  const label = (
    <motion.span style={{ x: labelX, y: labelY }} className="inline-flex items-center gap-2.5">
      {children}
    </motion.span>
  );
  const internal = href.startsWith("/") || href.startsWith("#");
  const external = href.startsWith("http");

  return (
    // Il padding allarga l'area in cui il bottone "sente" il cursore
    <span onPointerMove={onMove} onPointerLeave={reset} className="-m-5 inline-block p-5">
      <motion.span style={{ x, y }} className="inline-block">
        {internal ? (
          <Link href={href} className={className}>
            {label}
          </Link>
        ) : (
          <a href={href} className={className} {...(external && { target: "_blank", rel: "noopener noreferrer" })}>
            {label}
          </a>
        )}
      </motion.span>
    </span>
  );
}

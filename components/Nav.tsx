"use client";

import { motion } from "motion/react";
import { BRAND } from "@/lib/brand";

export default function Nav() {
  return (
    <motion.nav
      initial={{ y: -24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="sticky top-0 z-20 border-b border-hh-cream/10 bg-hh-green/70 backdrop-blur-md"
    >
      <div className="mx-auto flex w-full max-w-[1680px] items-center justify-between px-4 py-4 sm:px-6 lg:px-10 xl:px-16">
        <a href="#top" className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-md border-2 border-hh-yellow bg-hh-green-darker font-display text-sm font-bold text-hh-yellow">
            H
          </span>
          <span className="font-display text-lg font-semibold tracking-wide text-hh-yellow sm:text-xl">
            HH GOA <span className="text-hh-cream/50">/ frame lab</span>
          </span>
        </a>
        <a
          href={BRAND.applyUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-widest text-hh-cream/70 transition hover:text-hh-yellow sm:text-sm"
        >
          Apply
          <span className="transition-transform group-hover:translate-x-1">→</span>
        </a>
      </div>
    </motion.nav>
  );
}

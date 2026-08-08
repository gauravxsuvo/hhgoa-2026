"use client";

import { motion, type Variants } from "motion/react";
import { BRAND } from "@/lib/brand";
import HeroPreview from "./HeroPreview";

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.1 } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 28, scale: 0.96 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  },
};

export default function Hero() {
  return (
    <header id="top" className="mx-auto w-full max-w-[1680px] px-4 pb-6 pt-14 sm:px-6 lg:px-10 lg:pt-20 xl:px-16">
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="flex flex-col items-center gap-10 text-center lg:flex-row lg:items-center lg:justify-between lg:gap-12 lg:text-left"
      >
        <div className="flex max-w-2xl flex-col items-center gap-3 lg:items-start">
          <motion.p
            variants={item}
            className="font-mono text-xs font-semibold tracking-[0.3em] text-hh-yellow/80"
          >
            {BRAND.location} · {BRAND.dates}
          </motion.p>
          <motion.h1
            variants={item}
            className="font-display text-4xl font-semibold text-hh-cream sm:text-5xl md:text-6xl lg:text-7xl"
          >
            Build your <span className="text-hh-yellow">#FrameInGoa</span>
          </motion.h1>
          <motion.p
            variants={item}
            className="max-w-xl font-mono text-sm text-hh-cream/70 sm:text-base"
          >
            Upload a photo. Get a Hacker House Goa 2026 profile frame or Builder ID card in
            seconds. Download it, or share it straight to X.
          </motion.p>
          <motion.div
            variants={item}
            className="mt-2 inline-flex items-center gap-2 rounded-full border border-hh-pink/40 bg-hh-pink/10 px-4 py-1.5 font-mono text-[11px] uppercase tracking-widest text-hh-pink"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-hh-pink" />
            No login · One pass · Nothing leaves your browser until you share
          </motion.div>
        </div>

        <div className="hidden shrink-0 sm:block">
          <HeroPreview />
        </div>
      </motion.div>
    </header>
  );
}

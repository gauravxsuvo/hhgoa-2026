"use client";

import { motion } from "motion/react";
import { BRAND } from "@/lib/brand";

export default function Footer() {
  return (
    <motion.footer
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5 }}
      className="relative z-10 border-t border-hh-cream/10 px-4 py-10 sm:px-6 lg:px-8"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-4 text-center">
        <a
          href={BRAND.applyUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="pixel-btn bg-hh-yellow text-hh-green-darker"
        >
          Apply to Hacker House Goa 2026 →
        </a>
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-hh-cream/40">
          {BRAND.tagline}
        </p>
        <p className="max-w-md font-mono text-xs text-hh-cream/40">
          Unofficial fan-built tool for{" "}
          <a
            href={BRAND.siteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-hh-yellow"
          >
            Hacker House Goa 2026
          </a>
          . Runs entirely from your photo — nothing is uploaded unless you tap Share.
        </p>
      </div>
    </motion.footer>
  );
}

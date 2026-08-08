"use client";

import { motion } from "motion/react";
import { BRAND } from "@/lib/brand";
import { GithubIcon, LinkedinIcon, XIcon } from "./icons";

export default function Footer() {
  const { github, linkedin, twitter } = BRAND.creator;
  const hasCredit = Boolean(github || linkedin || twitter);

  return (
    <motion.footer
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5 }}
      className="relative z-10 border-t border-hh-cream/10 px-4 py-10 sm:px-6 lg:px-10 xl:px-16"
    >
      <div className="mx-auto flex w-full max-w-[1680px] flex-col items-center gap-4 text-center">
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
          . It runs entirely from your photo, and nothing is uploaded unless you tap Share.
        </p>

        {hasCredit && (
          <div className="mt-1 flex items-center gap-4 font-mono text-xs text-hh-cream/50">
            <span>Built by</span>
            <span className="flex items-center gap-3">
              {github && (
                <a
                  href={github}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub"
                  className="text-hh-cream/60 transition-colors hover:text-hh-yellow"
                >
                  <GithubIcon className="h-4 w-4" />
                </a>
              )}
              {linkedin && (
                <a
                  href={linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                  className="text-hh-cream/60 transition-colors hover:text-hh-yellow"
                >
                  <LinkedinIcon className="h-4 w-4" />
                </a>
              )}
              {twitter && (
                <a
                  href={twitter}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="X (Twitter)"
                  className="text-hh-cream/60 transition-colors hover:text-hh-yellow"
                >
                  <XIcon className="h-4 w-4" />
                </a>
              )}
            </span>
          </div>
        )}
      </div>
    </motion.footer>
  );
}

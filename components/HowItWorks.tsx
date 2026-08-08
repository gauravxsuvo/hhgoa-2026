"use client";

import { motion } from "motion/react";

const STEPS = [
  {
    n: "01",
    title: "Drop your photo",
    body: "Any shape works: portrait, landscape, off-center. We cover-fit it, so there's no pre-cropping needed.",
  },
  {
    n: "02",
    title: "Position it",
    body: "Drag to reposition, pinch or scroll to zoom. What you see is exactly what gets exported.",
  },
  {
    n: "03",
    title: "Download or ship it",
    body: "Grab the PNG, or share straight to X. It's tagged #FrameInGoa with a real image preview.",
  },
];

export default function HowItWorks() {
  return (
    <section className="mx-auto w-full max-w-[1680px] px-4 pb-4 pt-2 sm:px-6 lg:px-10 xl:px-16">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5">
        {STEPS.map((s, i) => (
          <motion.div
            key={s.n}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5, delay: i * 0.12, ease: "easeOut" }}
            className="relative overflow-hidden rounded-2xl border border-hh-cream/10 bg-black/15 p-5"
          >
            <span className="font-display text-4xl font-semibold text-hh-yellow/25">{s.n}</span>
            <h3 className="mt-1 font-display text-xl font-semibold text-hh-cream">{s.title}</h3>
            <p className="mt-1.5 font-mono text-sm leading-relaxed text-hh-cream/60">{s.body}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

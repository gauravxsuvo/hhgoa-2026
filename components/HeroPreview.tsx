"use client";

import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { drawScene, initialTransform } from "@/lib/canvasDraw";
import { FORMAT_META } from "@/lib/brand";

const SAMPLE_FIELDS = {
  name: "Ada Lovelace",
  role: "Full-stack · Rust & React",
  title: "Chief of Sunset Standups",
};

export default function HeroPreview() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      document.fonts.load('700 100px "Imbue"'),
      document.fonts.load('600 100px "Imbue"'),
      document.fonts.load('700 30px "Victor Mono"'),
      document.fonts.load('600 30px "Victor Mono"'),
      document.fonts.ready,
    ]).finally(() => {
      if (cancelled) return;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!ctx) return;
      drawScene(ctx, "card", null, initialTransform(), SAMPLE_FIELDS);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const { w, h } = FORMAT_META.card;

  return (
    <motion.div
      initial={{ opacity: 0, y: 40, rotate: 10 }}
      animate={{ opacity: 1, y: 0, rotate: 6 }}
      transition={{ duration: 0.8, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ rotate: 2, y: -6 }}
      className="relative mx-auto w-full max-w-[280px]"
    >
      <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-hh-yellow/10 blur-2xl" />
      <canvas
        ref={canvasRef}
        width={w}
        height={h}
        className="w-full rounded-2xl shadow-2xl shadow-black/50 ring-1 ring-hh-cream/10"
        aria-hidden="true"
      />
      <div className="absolute -bottom-4 -left-4 rounded-full border-2 border-hh-green-darker bg-hh-pink px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-hh-cream shadow-lg">
        Sample output
      </div>
    </motion.div>
  );
}

"use client";

import { motion, useScroll, useTransform } from "motion/react";

function Palm({ className, flip }: { className?: string; flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 200 260"
      className={className}
      style={flip ? { transform: "scaleX(-1)" } : undefined}
      fill="none"
    >
      <path
        d="M100 260 C96 190 96 140 100 90"
        stroke="currentColor"
        strokeWidth="7"
        strokeLinecap="round"
      />
      {[
        [100, 90, 20, 40, -60, 30],
        [100, 90, 180, 40, 160, 30],
        [100, 90, 55, 15, 30, -30],
        [100, 90, 145, 15, 170, -30],
        [100, 90, 100, 5, 95, -45],
        [100, 90, 100, 10, 130, -40],
      ].map(([x1, y1, cx, cy, x2, y2], i) => (
        <path
          key={i}
          d={`M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}`}
          stroke="currentColor"
          strokeWidth="6"
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}

export default function BackgroundArt() {
  const { scrollY } = useScroll();
  const leftY = useTransform(scrollY, [0, 800], [0, -60]);
  const rightY = useTransform(scrollY, [0, 800], [0, -100]);
  const sunY = useTransform(scrollY, [0, 600], [0, 40]);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <motion.div
        style={{ y: sunY }}
        className="absolute -top-24 left-1/2 h-[520px] w-[520px] -translate-x-1/2 rounded-full opacity-[0.14]"
      >
        <div
          className="h-full w-full rounded-full"
          style={{
            background:
              "radial-gradient(circle, var(--hh-yellow) 0%, rgba(254,225,1,0.4) 35%, transparent 70%)",
          }}
        />
      </motion.div>

      <motion.div style={{ y: leftY }} className="absolute -left-10 bottom-0 text-hh-green-dark/40 sm:-left-6">
        <Palm className="h-[220px] w-[170px] sm:h-[320px] sm:w-[240px]" />
      </motion.div>
      <motion.div style={{ y: rightY }} className="absolute -right-10 bottom-0 text-hh-green-dark/30 sm:-right-8">
        <Palm className="h-[260px] w-[200px] sm:h-[380px] sm:w-[280px]" flip />
      </motion.div>

      <div
        className="absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            "radial-gradient(circle, var(--hh-cream) 1px, transparent 1px)",
          backgroundSize: "26px 26px",
        }}
      />
    </div>
  );
}

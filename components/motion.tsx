"use client";

// Small, quick motion helpers. Short durations so a screenshare stays readable.
// MotionConfig reducedMotion="user" (in QuorumApp) honours the phone's reduce-motion setting.

import NumberFlow from "@number-flow/react";
import { motion } from "motion/react";
import type { ReactNode } from "react";

export function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -40px 0px" }}
      transition={{ duration: 0.35, ease: "easeOut", delay }}
    >
      {children}
    </motion.div>
  );
}

/** An animated number that rolls to its new value when the data changes. */
export function Num({ value, decimals = 0, suffix = "" }: { value: number; decimals?: number; suffix?: string }) {
  return (
    <NumberFlow
      value={value}
      suffix={suffix}
      format={{ minimumFractionDigits: decimals, maximumFractionDigits: decimals }}
      className="stat"
    />
  );
}

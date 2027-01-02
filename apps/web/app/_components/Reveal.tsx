'use client';

import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { motion as tokens } from '@diamotion/design';

/** Fade-and-rise entrance for UI chrome. Respects prefers-reduced-motion. */
export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: tokens.duration.slow,
        ease: [...tokens.ease.enter],
        delay,
      }}
    >
      {children}
    </motion.div>
  );
}

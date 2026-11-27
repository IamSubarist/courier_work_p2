import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

export const EXPO_OUT = [0.16, 1, 0.3, 1] as const;

export function FadeSlideIn({
  children,
  delay = 0,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, delay, ease: EXPO_OUT }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

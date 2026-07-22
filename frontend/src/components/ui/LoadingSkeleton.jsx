import React from 'react';
import { motion } from 'framer-motion';

export default function LoadingSkeleton({ className = "h-32", ...props }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className={`bg-[var(--bg-subtle)] border border-[var(--border)] rounded-md animate-pulse ${className}`}
      {...props}
    />
  );
}

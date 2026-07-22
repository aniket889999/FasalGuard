import React from 'react';
import { motion } from 'framer-motion';

export default function ChartCard({ title, subtitle, action, children, className = '' }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`card flex flex-col ${className}`}
    >
      <div className="flex items-center justify-between p-4 border-b border-[var(--border)] shrink-0">
        <div>
          <h6 className="text-[13px] font-bold text-[var(--text-dark)]">{title}</h6>
          {subtitle && <p className="text-[11px] text-[var(--text-muted)] mt-0.5">{subtitle}</p>}
        </div>
        {action && <div>{action}</div>}
      </div>
      <div className="p-4 flex-1 min-h-[250px]">
        {children}
      </div>
    </motion.div>
  );
}

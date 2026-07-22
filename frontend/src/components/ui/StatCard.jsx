import React from 'react';
import { motion } from 'framer-motion';

export default function StatCard({ title, value, trend, icon: Icon, children }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="card p-4 relative overflow-hidden flex flex-col justify-between"
    >
      <div className="flex justify-between items-start mb-2 z-10">
        <div>
          <h6 className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider mb-1">{title}</h6>
          <div className="text-xl font-bold text-[var(--text-dark)]">{value}</div>
          {trend && (
            <div className={`text-xs font-semibold mt-1 flex items-center gap-1 ${trend.positive ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
              {trend.value}
            </div>
          )}
        </div>
        {Icon && (
          <div className="text-[var(--text-muted)] opacity-50">
            <Icon size={20} />
          </div>
        )}
      </div>
      {children && (
        <div className="h-10 mt-2 z-10 -mx-2 -mb-2">
          {children}
        </div>
      )}
    </motion.div>
  );
}

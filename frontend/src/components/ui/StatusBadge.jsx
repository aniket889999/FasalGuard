import React from 'react';

export default function StatusBadge({ status, type = 'primary', className = '' }) {
  const getColors = () => {
    switch (type) {
      case 'success': return 'bg-[var(--success-soft)] text-[var(--success)]';
      case 'danger': return 'bg-[var(--danger-soft)] text-[var(--danger)]';
      case 'warning': return 'bg-[var(--warn-soft)] text-[var(--warn)]';
      case 'info': return 'bg-[var(--info-soft)] text-[var(--info)]';
      default: return 'bg-[var(--primary-soft)] text-[var(--primary)]';
    }
  };

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${getColors()} ${className}`}>
      {status}
    </span>
  );
}

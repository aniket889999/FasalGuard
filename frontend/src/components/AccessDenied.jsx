import React from 'react';
import { Shield, ArrowLeft } from './Icon';

export default function AccessDenied({ onBack }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 bg-[var(--bg-base)] text-center h-full min-h-0">
      <div className="bg-[var(--bg-card)] border border-[var(--danger)] rounded-2xl p-8 max-w-md w-full shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1 bg-[var(--danger)]" />
        
        <div className="bg-red-500/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
          <Shield size={32} className="text-[var(--danger)]" />
        </div>
        
        <h2 className="text-2xl font-bold text-[var(--text)] mb-2">Access Denied</h2>
        <p className="text-[var(--text-muted)] text-sm mb-6 leading-relaxed">
          Your current operator clearance level does not permit access to this module. Please contact the Systems Administrator for clearance elevation.
        </p>
        
        <button onClick={onBack} className="btn btn-ghost border border-[var(--border)] w-full py-2 flex items-center justify-center gap-2">
          <ArrowLeft size={16} /> Return to Dashboard
        </button>
      </div>
    </div>
  );
}

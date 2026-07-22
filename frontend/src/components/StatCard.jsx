import React from "react"

export default function StatCard({ icon, label, value, color = "var(--primary)" }) {
  return (
    <div 
      className="card-sm border-l-[3px]"
      style={{ borderLeftColor: color }}
    >
      <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] font-medium tracking-wide">
        <span>{icon}</span>
        <span className="uppercase text-[10px] tracking-wider">{label}</span>
      </div>
      <div className="text-lg font-bold text-[var(--text)] mt-1 font-mono">
        {value}
      </div>
    </div>
  )
}

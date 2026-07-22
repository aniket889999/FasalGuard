import React from "react"
import { Sprout, Trees, Flower2, Wheat, Scissors } from "./Icon"

const STAGES = ["sowing", "vegetative", "flowering", "maturity", "harvest"]
const ICONS = {
  sowing: <Sprout size={16} />,
  vegetative: <Trees size={16} />,
  flowering: <Flower2 size={16} />,
  maturity: <Wheat size={16} />,
  harvest: <Scissors size={16} />
}
const LABELS = {
  sowing: "Sowing",
  vegetative: "Vegetative",
  flowering: "Flowering",
  maturity: "Maturity",
  harvest: "Harvest"
}

export default function PhenologyBar({ currentStage = "sowing" }) {
  const normalizedStage = currentStage ? currentStage.toLowerCase() : "sowing"
  const currentIdx = STAGES.indexOf(normalizedStage) >= 0 ? STAGES.indexOf(normalizedStage) : 0

  return (
    <div className="w-full flex items-center justify-between relative px-2 font-sans py-4">
      {/* Background/Progress Connecting Lines */}
      <div className="absolute left-6 right-6 top-[30px] h-1 bg-[var(--border)] -translate-y-1/2 z-0 rounded-full" />
      
      {/* Active Completed Lines */}
      <div 
        className="absolute left-6 top-[30px] h-1 bg-[var(--primary)] -translate-y-1/2 z-0 rounded-full transition-all duration-700 ease-out"
        style={{
          width: `${(currentIdx / (STAGES.length - 1)) * 100}%`,
          maxWidth: "calc(100% - 48px)"
        }}
      />

      {/* Nodes */}
      {STAGES.map((stage, idx) => {
        const isCompleted = idx < currentIdx
        const isCurrent = idx === currentIdx
        const label = LABELS[stage]
        const icon = ICONS[stage]

        return (
          <div key={stage} className="flex flex-col items-center z-10 relative select-none">
            {/* Circle Badge Node */}
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300 ${
                isCompleted
                  ? "bg-[var(--primary)] text-white"
                  : isCurrent
                    ? "bg-[var(--accent)] text-white ring-4 ring-[var(--accent-glow)] scale-110"
                    : "bg-[var(--bg-card2)] border-2 border-[var(--border)] text-[var(--text-muted)]"
              }`}
            >
              {icon}
            </div>
            
            {/* Text Label */}
            <span
              className={`text-[10px] font-semibold uppercase tracking-wider mt-2 transition-colors duration-300 ${
                isCurrent
                  ? "text-[var(--accent)]"
                  : isCompleted
                    ? "text-[var(--primary)]"
                    : "text-[var(--text-muted)]"
              }`}
            >
              {label}
            </span>
          </div>
        )
      })}
    </div>
  )
}

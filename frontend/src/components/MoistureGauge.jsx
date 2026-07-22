import React from "react"
import { motion } from "framer-motion"

export default function MoistureGauge({ value = 0, size = 120 }) {
  const safeValue = Math.max(0, Math.min(100, value))
  const targetFraction = safeValue / 100

  // Determine color based on soil moisture range
  const getGaugeColor = (val) => {
    if (val < 30) return "var(--danger)" // Dry / Danger
    if (val < 50) return "var(--warn)" // Low
    if (val < 70) return "var(--primary)" // Optimal
    return "var(--accent)" // Wet
  }

  const color = getGaugeColor(safeValue)

  return (
    <div className="flex flex-col items-center justify-center font-sans select-none" style={{ width: size }}>
      <svg width="100%" viewBox="0 0 120 70" className="overflow-visible">
        {/* Background Arc */}
        <path
          d="M 10,60 A 50,50 0 0,1 110,60"
          fill="none"
          stroke="var(--bg-card2)"
          strokeWidth="12"
          strokeLinecap="round"
        />
        {/* Value Fill Arc */}
        <motion.path
          d="M 10,60 A 50,50 0 0,1 110,60"
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: targetFraction }}
          transition={{ duration: 1, ease: "easeOut" }}
        />
        {/* Value Text */}
        <text
          x="60"
          y="50"
          textAnchor="middle"
          fill="var(--text)"
          className="text-2xl font-bold fill-white"
        >
          {safeValue.toFixed(0)}%
        </text>
        {/* Label */}
        <text
          x="60"
          y="68"
          textAnchor="middle"
          fill="var(--text-muted)"
          className="text-[10px] fill-gray-400 font-medium tracking-wide uppercase"
        >
          Soil Moisture
        </text>
      </svg>
    </div>
  )
}

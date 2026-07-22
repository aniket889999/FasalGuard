import React from "react"
import { alertPillClass, alertGlowClass } from "../utils"
import { CheckCircle, Leaf, Droplets, AlertTriangle, AlertOctagon } from "./Icon"

export default function AlertBadge({ level = "none" }) {
  const normalizedLevel = level ? level.toLowerCase() : "none"

  const config = {
    none: {
      icon: <CheckCircle size={12} className="mr-1" />,
      label: "No Stress"
    },
    low: {
      icon: <Leaf size={12} className="mr-1" />,
      label: "Low Stress"
    },
    medium: {
      icon: <Droplets size={12} className="mr-1" />,
      label: "Moderate"
    },
    high: {
      icon: <AlertTriangle size={12} className="mr-1" />,
      label: "High Stress"
    },
    critical: {
      icon: <AlertOctagon size={12} className="mr-1" />,
      label: "Critical"
    }
  }

  const { icon, label } = config[normalizedLevel] || config.none

  return (
    <span className={`${alertPillClass(normalizedLevel)} ${alertGlowClass(normalizedLevel)} select-none`}>
      {icon}
      {label}
    </span>
  )
}

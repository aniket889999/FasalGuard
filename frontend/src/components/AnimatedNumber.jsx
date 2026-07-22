import React, { useEffect, useState, useRef } from 'react'
import { motion } from 'framer-motion'

export default function AnimatedNumber({ 
  value = 0, 
  duration = 800, 
  formatter = (v) => Math.round(v).toLocaleString(), 
  className = "" 
}) {
  const [displayValue, setDisplayValue] = useState(0)
  const frameRef = useRef(null)
  const valueRef = useRef(value)
  valueRef.current = value

  useEffect(() => {
    let startTimestamp = null
    const startVal = 0

    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp
      const progress = Math.min((timestamp - startTimestamp) / duration, 1)
      const currentVal = startVal + progress * (valueRef.current - startVal)
      
      setDisplayValue(currentVal)
      
      if (progress < 1) {
        frameRef.current = requestAnimationFrame(step)
      }
    }

    frameRef.current = requestAnimationFrame(step)

    return () => {
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current)
      }
    }
  }, [value, duration])

  return (
    <motion.span 
      initial={{ opacity: 0, y: -6 }} 
      animate={{ opacity: 1, y: 0 }} 
      transition={{ duration: 0.3 }}
      className={className}
    >
      {formatter(displayValue)}
    </motion.span>
  )
}

import React, { useEffect, useState, useCallback, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle, XCircle, AlertTriangle, Info, X } from './Icon'

const TYPE_CONFIGS = {
  success: {
    icon: <CheckCircle size={16} />,
    color: 'var(--primary)',
    bg: 'var(--primary-glow)',
    borderColor: 'rgba(16, 185, 129, 0.3)'
  },
  error: {
    icon: <XCircle size={16} />,
    color: 'var(--danger)',
    bg: 'rgba(239, 68, 68, 0.12)',
    borderColor: 'rgba(239, 68, 68, 0.3)'
  },
  warning: {
    icon: <AlertTriangle size={16} />,
    color: 'var(--warn)',
    bg: 'rgba(245, 158, 11, 0.12)',
    borderColor: 'rgba(245, 158, 11, 0.3)'
  },
  info: {
    icon: <Info size={16} />,
    color: 'var(--accent)',
    bg: 'var(--accent-glow)',
    borderColor: 'rgba(99, 102, 241, 0.3)'
  }
}

function ToastItem({ id, type, message, onDismiss }) {
  const config = TYPE_CONFIGS[type] || TYPE_CONFIGS.info

  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss(id)
    }, 4000)
    return () => clearTimeout(timer)
  }, [id, onDismiss])

  return (
    <motion.div
      initial={{ opacity: 0, x: 64, scale: 0.9 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 64, scale: 0.9 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      layout
      style={{
        background: 'var(--bg-card)',
        border: `1px solid ${config.borderColor}`,
        borderRadius: 'var(--r-lg)',
        padding: 'var(--sp-3) var(--sp-4)',
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--sp-3)',
        minWidth: '280px',
        maxWidth: '380px',
        boxShadow: 'var(--shadow-lg)',
        borderLeft: `3px solid ${config.color}`
      }}
    >
      <div style={{ color: config.color, display: 'flex', alignItems: 'center' }}>
        {config.icon}
      </div>
      <div style={{ flex: 1, fontSize: 'var(--text-sm)', color: 'var(--text)', lineHeight: 1.4 }}>
        {message}
      </div>
      <button
        onClick={() => onDismiss(id)}
        style={{
          background: 'none',
          border: 'none',
          color: 'var(--text-faint)',
          cursor: 'pointer',
          padding: 0,
          display: 'flex',
          alignItems: 'center'
        }}
        className="hover:text-[var(--text)] transition-colors"
      >
        <X size={14} />
      </button>
    </motion.div>
  )
}

export default function ToastContainer({ toasts = [], removeToast }) {
  return (
    <div
      style={{
        position: 'fixed',
        bottom: '16px',
        right: '16px',
        zIndex: 'var(--z-toast, 9999)',
        display: 'flex',
        flexDirection: 'col',
        gap: '8px',
        pointerEvents: 'none'
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', pointerEvents: 'auto' }}>
        <AnimatePresence mode="popLayout">
          {toasts.map((toast) => (
            <ToastItem
              key={toast.id}
              id={toast.id}
              type={toast.type}
              message={toast.message}
              onDismiss={removeToast}
            />
          ))}
        </AnimatePresence>
      </div>
    </div>
  )
}

export function useToast() {
  const [toasts, setToasts] = useState([])

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const addToast = useCallback((type, message) => {
    setToasts((prev) => [...prev, { id: Date.now() + Math.random(), type, message }])
  }, [])

  const toast = useMemo(() => ({
    success: (msg) => addToast('success', msg),
    error: (msg) => addToast('error', msg),
    warning: (msg) => addToast('warning', msg),
    info: (msg) => addToast('info', msg)
  }), [addToast])

  return { toasts, toast, removeToast }
}

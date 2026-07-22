import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { severityColor, formatINR, ndviLabel } from '../utils'
import { Satellite, Leaf, CheckCircle, XCircle, Info, Download, ChevronDown, ChevronUp, RefreshCw } from './Icon'
import { triggerPrintReport } from './AssessmentReport'
import { slideInPanel, fadeSlideUp } from '../animation'

export default function AssessmentPanel({ plot, assessment, onRunAssessment, loading, toast, userRole }) {
  const [progressWidth, setProgressWidth] = useState(0)
  const [expandedSection, setExpandedSection] = useState('telemetry')

  useEffect(() => {
    if (assessment && !loading) {
      setProgressWidth(0)
      const timer = setTimeout(() => {
        setProgressWidth((assessment.loss_pct ?? 0) * 100)
      }, 150)
      return () => clearTimeout(timer)
    } else {
      setProgressWidth(0)
    }
  }, [assessment, loading])

  const canRunAssessment = userRole === 'SUPER_ADMIN' || userRole === 'INSURANCE_ANALYST'

  const toggleSection = (section) => {
    setExpandedSection(expandedSection === section ? null : section)
  }

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={plot?.id || 'empty'}
        variants={slideInPanel}
        initial="hidden"
        animate="visible"
        exit="hidden"
        className="h-full flex flex-col"
      >
        {!plot ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-6 py-12">
            <div className="mb-4 text-[var(--primary-soft)] animate-pulse">
              <Satellite size={48} />
            </div>
            <div className="text-base font-bold text-[var(--text-primary)] mb-1">Select a Farm Plot</div>
            <div className="text-xs text-[var(--text-muted)]">Click any map boundary or search in the sidebar to load telemetry.</div>
          </div>
        ) : (
          <div className="flex flex-col gap-4 h-full relative">
            {/* Header info */}
            <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded-xl p-4 flex items-center justify-between shrink-0 shadow-sm">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-base font-bold text-[var(--text-primary)]">{plot.farmer_name}</span>
                  <span className="bg-[var(--bg-subtle)] text-[var(--text-secondary)] text-[10px] px-2 py-0.5 rounded-full font-semibold select-none">{plot.district}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="pill pill-emerald text-[10px] font-bold select-none">{plot.crop_type}</span>
                  <span className="pill pill-indigo text-[10px] font-bold select-none">{plot.area_ha.toFixed(1)} ha</span>
                </div>
              </div>
              
              <div className="text-right text-[10px] text-[var(--text-muted)] font-mono">
                <div className="font-semibold text-[var(--text-secondary)]">Sentinel-2 Feed</div>
                <div className="mt-0.5">Aug 2023 Window</div>
              </div>
            </div>

            {loading ? (
              /* Skeleton Loading State */
              <div className="flex-1 flex flex-col gap-4 overflow-hidden">
                <div className="grid grid-cols-3 gap-4">
                  <div className="col-span-2 h-24 rounded-xl bg-[var(--bg-subtle)] animate-pulse border border-[var(--border)]" />
                  <div className="col-span-1 h-24 rounded-xl bg-[var(--bg-subtle)] animate-pulse border border-[var(--border)]" />
                </div>
                <div className="h-24 rounded-xl bg-[var(--bg-subtle)] animate-pulse border border-[var(--border)]" />
                <div className="h-48 rounded-xl bg-[var(--bg-subtle)] animate-pulse border border-[var(--border)]" />
                <div className="flex items-center justify-center h-full text-[var(--text-muted)] text-sm font-semibold gap-2">
                  <RefreshCw size={16} className="animate-spin text-[var(--primary)]" />
                  Analyzing Sentinel Telemetry...
                </div>
              </div>
            ) : !assessment ? (
              <div className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-[var(--border)] rounded-xl p-6 text-center bg-[var(--bg-subtle)]">
                <div className="mb-4 text-[var(--text-muted)]">
                  <Leaf size={40} />
                </div>
                <div className="text-sm font-bold text-[var(--text-primary)] mb-2">Evidence Not Analyzed</div>
                <p className="text-xs text-[var(--text-secondary)] max-w-xs mb-6 leading-relaxed">
                  Analyze Sentinel-2 parametric indicators to evaluate crop health and determine claim eligibility.
                </p>
                <button
                  onClick={() => {
                    if (!canRunAssessment) {
                      toast.error('Only Insurance Analysts and Super Admins can run telemetry assessments.');
                      return;
                    }
                    onRunAssessment(plot.id);
                  }}
                  disabled={!canRunAssessment}
                  className="btn btn-primary h-11 px-6 rounded-lg flex items-center justify-center gap-2 cursor-pointer shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Satellite size={16} />
                  <span>Analyze Telemetry</span>
                </button>
              </div>
            ) : (
              <motion.div variants={fadeSlideUp} initial="hidden" animate="visible" className="flex-1 flex flex-col gap-4 overflow-y-auto custom-scrollbar pr-2 pb-6">
                
                {/* 1. Verdict & Confidence Row */}
                <div className="grid grid-cols-3 gap-4 shrink-0">
                  <div className={`col-span-2 rounded-xl p-4 border flex flex-col justify-center gap-2 shadow-sm ${
                    assessment.triggered 
                      ? 'bg-[var(--primary-soft)] border-[var(--primary)] text-[var(--primary)]'
                      : 'bg-[var(--danger-soft)] border-[var(--danger)] text-[var(--danger)]'
                  }`}>
                    <span className="text-[10px] uppercase tracking-wider font-extrabold opacity-80">
                      Claim Verdict
                    </span>
                    <div className="flex items-center gap-2">
                      {assessment.triggered ? (
                        <>
                          <CheckCircle size={20} />
                          <span className="text-sm font-extrabold tracking-wide uppercase">Payout Recommended</span>
                        </>
                      ) : (
                        <>
                          <XCircle size={20} />
                          <span className="text-sm font-extrabold tracking-wide uppercase">No Payout</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded-xl p-3 flex flex-col items-center justify-center gap-1 shadow-sm">
                    <span className="text-[9px] text-[var(--text-muted)] uppercase tracking-wider font-bold text-center">
                      Confidence
                    </span>
                    <div className="relative flex items-center justify-center w-12 h-12 mt-1">
                      <svg className="w-full h-full transform -rotate-90">
                        <circle cx="24" cy="24" r="20" className="stroke-[var(--bg-subtle)]" strokeWidth="4" fill="transparent" />
                        <circle 
                          cx="24" cy="24" r="20" 
                          className="stroke-[var(--primary)] transition-all duration-700 ease-out" 
                          strokeWidth="4" 
                          fill="transparent"
                          strokeDasharray="125"
                          strokeDashoffset={125 - (125 * (assessment.confidence_score ?? 0)) / 100}
                        />
                      </svg>
                      <span className="absolute text-[10px] font-mono font-bold text-[var(--text-primary)]">
                        {assessment.confidence_score !== null ? `${assessment.confidence_score}%` : '—'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 2. Payout Card */}
                <div className="bg-[var(--bg-surface)] border border-[var(--border)] p-5 rounded-xl flex items-center justify-between gap-4 shrink-0 shadow-sm">
                  <div>
                    <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider block font-bold mb-1">
                      Recommended Payout
                    </span>
                    <span className="text-3xl font-extrabold text-[var(--primary)] font-mono tracking-tighter block">
                      {assessment.triggered ? formatINR(assessment.payout?.amount_inr) : '₹0'}
                    </span>
                  </div>
                  <button
                    onClick={() => triggerPrintReport(plot, assessment)}
                    className="btn btn-outline border-[var(--border)] hover:border-[var(--primary)] text-[var(--text-secondary)] hover:text-[var(--primary)] h-10 px-4 rounded-lg flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <Download size={16} />
                    <span className="text-xs font-bold">Report</span>
                  </button>
                </div>

                {/* Progressive Disclosure: Accordions */}
                <div className="flex flex-col gap-3">
                  
                  {/* Telemetry Accordion */}
                  <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded-xl overflow-hidden shadow-sm">
                    <button 
                      onClick={() => toggleSection('telemetry')}
                      className="w-full flex items-center justify-between p-4 bg-[var(--bg-subtle)] hover:bg-[var(--bg-card2)] transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <Leaf size={16} className="text-[var(--accent)]" />
                        <span className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">Vegetation Telemetry (NDVI)</span>
                      </div>
                      {expandedSection === 'telemetry' ? <ChevronUp size={16} className="text-[var(--text-muted)]" /> : <ChevronDown size={16} className="text-[var(--text-muted)]" />}
                    </button>
                    <AnimatePresence>
                      {expandedSection === 'telemetry' && (
                        <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                          <div className="p-4 flex flex-col gap-4 bg-[var(--bg-surface)]">
                            <div className="grid grid-cols-2 gap-4">
                              <div className="bg-[var(--bg-subtle)] rounded-lg p-3 border border-[var(--border)]">
                                <div className="text-[9px] text-[var(--primary)] font-bold tracking-wider mb-1 uppercase">Before Damage</div>
                                <div className="text-xl font-extrabold text-[var(--text-primary)] font-mono">{assessment.ndvi_before?.toFixed(2) ?? '—'}</div>
                                <div className="text-[10px] text-[var(--text-muted)] font-medium mt-0.5">{ndviLabel(assessment.ndvi_before)}</div>
                              </div>
                              <div className="bg-[var(--bg-subtle)] rounded-lg p-3 border border-[var(--border)]">
                                <div className="text-[9px] text-[var(--danger)] font-bold tracking-wider mb-1 uppercase">After Damage</div>
                                <div className="text-xl font-extrabold text-[var(--text-primary)] font-mono">{assessment.ndvi_after?.toFixed(2) ?? '—'}</div>
                                <div className="text-[10px] text-[var(--text-muted)] font-medium mt-0.5">{ndviLabel(assessment.ndvi_after)}</div>
                              </div>
                            </div>
                            <div className="pt-2">
                              <div className="flex justify-between items-center text-xs mb-2">
                                <span className="text-[var(--text-secondary)] font-semibold">Crop Loss Ratio</span>
                                <span className="font-mono font-extrabold text-sm" style={{ color: severityColor(assessment.loss_pct) }}>
                                  {((assessment.loss_pct ?? 0) * 100).toFixed(1)}%
                                </span>
                              </div>
                              <div className="progress-track h-2.5 bg-[var(--bg-subtle)] rounded-full overflow-hidden">
                                <div
                                  className="progress-fill h-full rounded-full transition-all duration-1000 ease-out"
                                  style={{ width: `${progressWidth.toFixed(0)}%`, backgroundColor: severityColor(assessment.loss_pct) }}
                                />
                              </div>
                              <div className="flex justify-between items-center text-[10px] text-[var(--text-muted)] mt-2 font-medium">
                                <span>Decision Threshold: 30%</span>
                                <span>Delta: {(assessment.ndvi_delta ?? 0).toFixed(2)}</span>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Operational Rules Accordion */}
                  <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded-xl overflow-hidden shadow-sm">
                    <button 
                      onClick={() => toggleSection('rules')}
                      className="w-full flex items-center justify-between p-4 bg-[var(--bg-subtle)] hover:bg-[var(--bg-card2)] transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <Info size={16} className="text-[var(--info)]" />
                        <span className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">Parametric Logic & Rules</span>
                      </div>
                      {expandedSection === 'rules' ? <ChevronUp size={16} className="text-[var(--text-muted)]" /> : <ChevronDown size={16} className="text-[var(--text-muted)]" />}
                    </button>
                    <AnimatePresence>
                      {expandedSection === 'rules' && (
                        <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                          <div className="p-4 bg-[var(--bg-surface)] text-xs text-[var(--text-secondary)] space-y-3 font-mono">
                            <div>
                              <div className="text-[9px] font-bold text-[var(--text-muted)] uppercase font-sans mb-1">Loss Formula</div>
                              <div className="bg-[var(--bg-subtle)] p-2 rounded text-[11px] font-medium border border-[var(--border)]">
                                Loss % = (Before - After) / Before
                              </div>
                            </div>
                            <div>
                              <div className="text-[9px] font-bold text-[var(--text-muted)] uppercase font-sans mb-1">Payout Formula</div>
                              <div className="bg-[var(--bg-subtle)] p-2 rounded text-[11px] font-medium border border-[var(--border)]">
                                Payout = Loss % × Area × ₹50,000
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

              </motion.div>
            )}
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  )
}

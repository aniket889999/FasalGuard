import React, { useState } from 'react'
import { MapPin, Satellite, Zap, Shield, ChevronDown, ChevronRight, BarChart2 } from './Icon'
import PayoutDonutChart from './charts/PayoutDonutChart'
import { formatINR, severityColor } from '../utils'
import AnimatedNumber from './AnimatedNumber'

export default function SummaryPanel({ plots = [], assessments = [] }) {
  const [isOpen, setIsOpen] = useState(true)

  const totalPlots     = plots.length
  const assessedPlots  = Array.from(new Set(assessments.map(a => a.plot_id)))
  const triggeredCount = assessments.filter(a => a.triggered).length
  const totalPayout    = assessments.reduce((sum, a) => sum + (a.payout?.amount_inr || 0), 0)
  const triggeredAssessments = assessments.filter(a => a.triggered)
  const avgLoss        = triggeredAssessments.length > 0 ? (triggeredAssessments.reduce((sum, a) => sum + a.loss_pct, 0) / triggeredAssessments.length) * 100 : 0
  const criticalCount  = assessments.filter(a => a.loss_pct >= 0.60).length

  // 1. Group by crop and compute metrics
  const cropNames = Array.from(new Set(plots.map(p => p.crop_type.toLowerCase())))
  const cropData = cropNames.map(crop => {
    const cropPlots = plots.filter(p => p.crop_type.toLowerCase() === crop)
    const cropPlotIds = cropPlots.map(p => p.id)
    const cropAssessments = assessments.filter(a => cropPlotIds.includes(a.plot_id))
    const cropAssessed = Array.from(new Set(cropAssessments.map(a => a.plot_id))).length
    const cropTriggered = cropAssessments.filter(a => a.triggered).length
    const cropAvgLoss = cropAssessments.length > 0 ? (cropAssessments.reduce((sum, a) => sum + a.loss_pct, 0) / cropAssessments.length) * 100 : 0
    return {
      name: crop.charAt(0).toUpperCase() + crop.slice(1),
      total: cropPlots.length,
      assessed: cropAssessed,
      triggered: cropTriggered,
      avgLoss: cropAvgLoss
    }
  })

  // 2. Group by district and compute metrics
  const districtNames = Array.from(new Set(plots.map(p => p.district)))
  const districtData = districtNames.map(dist => {
    const distPlots = plots.filter(p => p.district === dist)
    const distPlotIds = distPlots.map(p => p.id)
    const distAssessments = assessments.filter(a => distPlotIds.includes(a.plot_id))
    const distTriggered = distAssessments.filter(a => a.triggered).length
    const distPayout = distAssessments.reduce((sum, a) => sum + (a.payout?.amount_inr || 0), 0)
    const distAvgLoss = distAssessments.length > 0 ? (distAssessments.reduce((sum, a) => sum + a.loss_pct, 0) / distAssessments.length) * 100 : 0
    
    let riskLevel = 'Low'
    if (distAvgLoss > 50) riskLevel = 'Critical'
    else if (distAvgLoss > 30) riskLevel = 'High'
    else if (distAvgLoss > 15) riskLevel = 'Medium'
    
    return {
      name: dist,
      total: distPlots.length,
      triggered: distTriggered,
      payout: distPayout,
      riskLevel: riskLevel,
      avgLoss: distAvgLoss
    }
  })

  return (
    <div className="bg-[var(--bg-card)] border-b border-[var(--border)] select-none transition-all duration-300">
      {/* Toggle strip bar */}
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className="px-6 py-2.5 flex items-center justify-between cursor-pointer hover:bg-[var(--bg-card2)]/50 transition-colors"
      >
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] font-semibold uppercase tracking-wider">
          <BarChart2 size={14} className="text-[var(--accent)]" />
          <span>Portfolio Overview & Recommended Claims Metrics</span>
        </div>
        <button className="text-[var(--text-muted)] hover:text-[var(--text)] transition-colors">
          {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        </button>
      </div>

      {isOpen && (
        <div className="px-6 pb-6 pt-3 space-y-6">
          {/* Main Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            
            {/* COLUMN 1: Portfolio Metrics & Donut Chart */}
            <div className="space-y-4">
              <div className="text-xs text-[var(--text-muted)] uppercase tracking-wider font-bold select-none">
                Portfolio Metrics
              </div>
              <div className="grid grid-cols-2 gap-4">
                
                <div className="flex flex-col gap-1 bg-[var(--bg-card2)] p-3 rounded-lg border border-[var(--border-soft)]">
                  <div className="flex items-center gap-1.5 label-xs text-[var(--text-muted)]">
                    <MapPin size={12} />
                    <span>Total Enrolled</span>
                  </div>
                  <span className="text-xl font-extrabold text-[var(--text)]">
                    <AnimatedNumber value={totalPlots} />
                  </span>
                </div>

                <div className="flex flex-col gap-1 bg-[var(--bg-card2)] p-3 rounded-lg border border-[var(--border-soft)]">
                  <div className="flex items-center gap-1.5 label-xs text-[var(--text-muted)]">
                    <Satellite size={12} />
                    <span>Assessed Plots</span>
                  </div>
                  <span className="text-xl font-extrabold text-[var(--accent)]">
                    <AnimatedNumber value={assessedPlots.length} />
                  </span>
                </div>

                <div className="flex flex-col gap-1 bg-[var(--bg-card2)] p-3 rounded-lg border border-[var(--border-soft)]">
                  <div className="flex items-center gap-1.5 label-xs text-[var(--text-muted)]">
                    <Zap size={12} />
                    <span>Payouts Recommended</span>
                  </div>
                  <span className={`text-xl font-extrabold ${triggeredCount > 0 ? 'text-[var(--danger)]' : 'text-[var(--text)]'}`}>
                    <AnimatedNumber value={triggeredCount} />
                  </span>
                </div>

                <div className="flex flex-col gap-1 bg-[var(--bg-card2)] p-3 rounded-lg border border-[var(--border-soft)]">
                  <div className="flex items-center gap-1.5 label-xs text-[var(--text-muted)]">
                    <Shield size={12} />
                    <span>High-Risk Plots</span>
                  </div>
                  <span className={`text-xl font-extrabold ${criticalCount > 0 ? 'text-[var(--danger)]' : 'text-[var(--text)]'}`}>
                    <AnimatedNumber value={criticalCount} />
                  </span>
                </div>

                <div className="flex flex-col gap-1 bg-[var(--bg-card2)] p-3 rounded-lg border border-[var(--border-soft)] col-span-2">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-1.5 label-xs text-[var(--text-muted)]">
                      <Zap size={12} />
                      <span>Total Recommended Payout</span>
                    </div>
                    <span className="text-[10px] text-[var(--text-muted)] font-mono">
                      Avg Loss: <strong className="text-[var(--text)]">{avgLoss.toFixed(1)}%</strong>
                    </span>
                  </div>
                  <span className="text-2xl font-extrabold text-[var(--primary)] mt-1">
                    <AnimatedNumber value={totalPayout} formatter={formatINR} />
                  </span>
                </div>

              </div>

              {/* Claims Distribution Pie Chart */}
              <div className="bg-[var(--bg-card2)] p-3 rounded-lg border border-[var(--border-soft)]">
                <div className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold mb-2 select-none">
                  Recommended Claims Distribution
                </div>
                <div className="h-[120px] flex items-center justify-center">
                  <PayoutDonutChart assessments={assessments} />
                </div>
              </div>
            </div>

            {/* COLUMN 2: Crop Risk Distribution Table */}
            <div className="space-y-3 bg-[var(--bg-card2)] p-4 rounded-lg border border-[var(--border-soft)] h-full min-h-[300px] overflow-y-auto">
              <div className="text-xs text-[var(--text-muted)] uppercase tracking-wider font-bold select-none">
                Crop-wise Risk Distribution
              </div>
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr>
                    <th className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold py-2 border-b border-[var(--border)]">Crop</th>
                    <th className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold py-2 border-b border-[var(--border)] text-center">Enrolled</th>
                    <th className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold py-2 border-b border-[var(--border)] text-center">Assessed</th>
                    <th className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold py-2 border-b border-[var(--border)] text-center">Payout Rec</th>
                    <th className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold py-2 border-b border-[var(--border)] text-right">Avg Loss %</th>
                  </tr>
                </thead>
                <tbody>
                  {cropData.map((crop) => (
                    <tr key={crop.name} className="hover:bg-[var(--bg-card)]/50 transition-colors">
                      <td className="py-2 border-b border-[var(--border-soft)] text-[var(--text)] font-semibold">{crop.name}</td>
                      <td className="py-2 border-b border-[var(--border-soft)] text-center text-[var(--text-soft)]">{crop.total}</td>
                      <td className="py-2 border-b border-[var(--border-soft)] text-center text-[var(--text-soft)]">{crop.assessed}</td>
                      <td className="py-2 border-b border-[var(--border-soft)] text-center text-[var(--text-soft)]">{crop.triggered}</td>
                      <td className="py-2 border-b border-[var(--border-soft)] text-right font-mono font-bold" style={{ color: severityColor(crop.avgLoss / 100) }}>
                        {crop.avgLoss.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* COLUMN 3: District Risk Summary Table */}
            <div className="space-y-3 bg-[var(--bg-card2)] p-4 rounded-lg border border-[var(--border-soft)] h-full min-h-[300px] overflow-y-auto">
              <div className="text-xs text-[var(--text-muted)] uppercase tracking-wider font-bold select-none">
                District-wise Risk Summary
              </div>
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr>
                    <th className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold py-2 border-b border-[var(--border)]">District</th>
                    <th className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold py-2 border-b border-[var(--border)] text-center">Plots</th>
                    <th className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold py-2 border-b border-[var(--border)] text-center">Payout Rec</th>
                    <th className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold py-2 border-b border-[var(--border)] text-right">Total Payout</th>
                    <th className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold py-2 border-b border-[var(--border)] text-right">Risk Level</th>
                  </tr>
                </thead>
                <tbody>
                  {districtData.map((dist) => (
                    <tr key={dist.name} className="hover:bg-[var(--bg-card)]/50 transition-colors">
                      <td className="py-2 border-b border-[var(--border-soft)] text-[var(--text)] font-semibold">{dist.name}</td>
                      <td className="py-2 border-b border-[var(--border-soft)] text-center text-[var(--text-soft)]">{dist.total}</td>
                      <td className="py-2 border-b border-[var(--border-soft)] text-center text-[var(--text-soft)]">{dist.triggered}</td>
                      <td className="py-2 border-b border-[var(--border-soft)] text-right font-mono text-[var(--primary)] font-semibold">
                        {formatINR(dist.payout)}
                      </td>
                      <td className="py-2 border-b border-[var(--border-soft)] text-right select-none">
                        <span className={`pill text-[9px] uppercase tracking-wider ${
                          dist.riskLevel === 'Critical' ? 'pill-red' :
                          dist.riskLevel === 'High' ? 'pill-amber' :
                          dist.riskLevel === 'Medium' ? 'pill-indigo' :
                          'pill-emerald'
                        }`}>
                          {dist.riskLevel}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

          </div>
        </div>
      )}
    </div>
  )
}


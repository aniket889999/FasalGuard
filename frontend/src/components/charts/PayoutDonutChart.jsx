import React from 'react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import { formatINR } from '../../utils'
import { Zap } from '../Icon'

export default function PayoutDonutChart({ assessments = [] }) {
  if (!assessments || assessments.length === 0) {
    return (
      <div className="space-y-2 select-none">
        <div className="skeleton h-[120px]" />
        <div className="skeleton h-[20px] w-1/2 mx-auto" />
      </div>
    )
  }

  const triggered = assessments.filter(a => a.triggered).length
  const notTriggered = assessments.filter(a => !a.triggered).length
  const totalPayout = assessments.reduce((sum, a) => sum + (a.payout?.amount_inr || 0), 0)

  const data = [
    { name: 'Payout Recommended', value: triggered, color: 'var(--danger)' },
    { name: 'Below Threshold', value: notTriggered, color: 'var(--primary)' }
  ]

  return (
    <div className="w-full flex flex-col relative select-none">
      <div className="relative w-full h-[120px]">
        {/* Center label (absolute positioned over chart) */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="value-xl">{triggered}</span>
          <span className="text-faint text-[9px] uppercase tracking-wider">Recommended</span>
        </div>

        <ResponsiveContainer width="100%" height={120}>
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={35}
              outerRadius={52}
              dataKey="value"
              strokeWidth={0}
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip 
              contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px', fontSize: 12 }} 
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-2 space-y-1.5 text-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[var(--text-muted)]">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: 'var(--danger)' }} />
            <span>Payout Recommended</span>
          </div>
          <span className="font-bold font-mono text-[var(--danger)]">{triggered}</span>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[var(--text-muted)]">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: 'var(--primary)' }} />
            <span>Below Threshold</span>
          </div>
          <span className="font-bold font-mono text-[var(--primary)]">{notTriggered}</span>
        </div>

        <hr className="divider" />

        <div className="flex items-center justify-between text-[var(--accent)] font-semibold">
          <div className="flex items-center gap-1.5">
            <Zap size={12} />
            <span>Total Recommended Payouts</span>
          </div>
          <span className="font-bold font-mono">{formatINR(totalPayout)}</span>
        </div>
      </div>
    </div>
  )
}

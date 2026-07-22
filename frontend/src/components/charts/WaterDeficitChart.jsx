import React from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ReferenceLine, Cell, ResponsiveContainer
} from 'recharts'
import { formatDate } from '../../utils'
import { Activity, CloudRain } from '../Icon'

export default function WaterDeficitChart({ advisories = [] }) {
  if (!advisories || advisories.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-6 text-center text-[var(--text-faint)] select-none">
        <Activity size={24} className="mb-2" style={{ color: 'var(--text-faint)' }} />
        <span className="text-xs">No history yet — run an advisory to begin tracking</span>
      </div>
    )
  }

  const data = [...advisories].reverse().map(a => ({
    date: formatDate(a.created_at),
    deficit: parseFloat(a.water_deficit_mm.toFixed(1)),
    level: a.alert_level
  }))

  const latestVal = data[data.length - 1]?.deficit ?? 0
  const isHighDeficit = latestVal > 10

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] font-medium tracking-wide uppercase">
          <CloudRain size={14} />
          <span className="label-xs">Water Deficit History</span>
        </div>
        <div 
          className="text-xs font-bold font-mono"
          style={{ color: isHighDeficit ? 'var(--warn)' : 'var(--text-muted)' }}
        >
          {latestVal.toFixed(1)} mm
        </div>
      </div>

      <ResponsiveContainer width="100%" height={140}>
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis 
            dataKey="date" 
            tick={{ fill: 'var(--text-muted)', fontSize: 10 }} 
            axisLine={{ stroke: 'var(--border)' }} 
            tickLine={false} 
          />
          <YAxis 
            tick={{ fill: 'var(--text-muted)', fontSize: 10 }} 
            axisLine={false} 
            tickLine={false} 
            unit=" mm"
          />
          <ReferenceLine 
            y={25} 
            stroke="var(--warn)" 
            strokeDasharray="4 4" 
            label={{ value: 'High risk', fill: 'var(--warn)', fontSize: 10, position: 'insideTopRight' }} 
          />
          <Bar dataKey="deficit" radius={[4, 4, 0, 0]}>
            {data.map((entry, index) => {
              let color = 'var(--primary)'
              const lvl = entry.level?.toLowerCase()
              if (lvl === 'medium') color = 'var(--warn)'
              else if (lvl === 'high') color = 'var(--orange)'
              else if (lvl === 'critical') color = 'var(--danger)'
              return <Cell key={`cell-${index}`} fill={color} />
            })}
          </Bar>
          <Tooltip 
            formatter={(value) => [`${value} mm`, 'Water Deficit']} 
            contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px', fontSize: 12 }} 
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

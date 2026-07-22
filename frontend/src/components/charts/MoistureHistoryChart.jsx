import React from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ReferenceLine, ResponsiveContainer
} from 'recharts'
import { formatDate, moistureColor } from '../../utils'
import { Activity, Gauge } from '../Icon'

export default function MoistureHistoryChart({ advisories = [] }) {
  if (!advisories || advisories.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-6 text-center text-[var(--text-faint)] select-none">
        <Activity size={24} className="mb-2" style={{ color: 'var(--text-faint)' }} />
        <span className="text-xs">No history yet — run an advisory to begin tracking</span>
      </div>
    )
  }

  const data = [...advisories].reverse().map((a, i) => ({
    date: formatDate(a.created_at),
    moisture: parseFloat(a.soil_moisture_pct.toFixed(1)),
    deficit: parseFloat(a.water_deficit_mm.toFixed(1)),
    index: i + 1
  }))

  const latestVal = data[data.length - 1]?.moisture ?? 0

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] font-medium tracking-wide uppercase">
          <Gauge size={14} />
          <span className="label-xs">Moisture Trend</span>
        </div>
        <div 
          className="text-xs font-bold font-mono"
          style={{ color: moistureColor(latestVal) }}
        >
          {latestVal.toFixed(1)}%
        </div>
      </div>

      <ResponsiveContainer width="100%" height={150}>
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis 
            dataKey="date" 
            tick={{ fill: 'var(--text-muted)', fontSize: 10 }} 
            axisLine={{ stroke: 'var(--border)' }} 
            tickLine={false} 
          />
          <YAxis 
            domain={[0, 100]} 
            ticks={[0, 25, 50, 75, 100]} 
            tick={{ fill: 'var(--text-muted)', fontSize: 10 }} 
            axisLine={false} 
            tickLine={false} 
          />
          <ReferenceLine 
            y={65} 
            stroke="var(--primary)" 
            strokeDasharray="4 4" 
            label={{ value: 'Optimal (65%)', fill: 'var(--primary)', fontSize: 10, position: 'insideTopRight' }} 
          />
          <ReferenceLine 
            y={30} 
            stroke="var(--danger)" 
            strokeDasharray="4 4" 
            label={{ value: 'Critical (30%)', fill: 'var(--danger)', fontSize: 10, position: 'insideTopRight' }} 
          />
          <Line 
            type="monotone" 
            dataKey="moisture" 
            stroke="var(--cyan)" 
            strokeWidth={2} 
            dot={{ fill: 'var(--cyan)', r: 4, strokeWidth: 0 }} 
            activeDot={{ r: 6, fill: 'var(--cyan)' }} 
          />
          <Tooltip 
            contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px', fontSize: 12 }} 
            formatter={(value) => [`${value}%`, 'Soil Moisture']} 
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

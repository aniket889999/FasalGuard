import React from 'react'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ReferenceLine, ResponsiveContainer
} from 'recharts'
import { formatDate } from '../../utils'
import { TrendingDown } from '../Icon'

export default function NDVIChart({ ndvi_before, ndvi_after, satellite_date_before, satellite_date_after }) {
  const data = [
    { date: formatDate(satellite_date_before), ndvi: ndvi_before, label: 'Before' },
    { date: formatDate(satellite_date_after),  ndvi: ndvi_after,  label: 'After'  }
  ]

  const delta = ndvi_after - ndvi_before
  const isLoss = ndvi_before > ndvi_after

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] font-medium tracking-wide uppercase">
          <TrendingDown size={14} />
          <span className="label-xs">NDVI Change</span>
        </div>
        <div 
          className="text-xs font-bold font-mono" 
          style={{ color: isLoss ? 'var(--danger)' : 'var(--primary)' }}
        >
          {isLoss ? `▼ ${Math.abs(delta).toFixed(3)}` : `▲ ${Math.abs(delta).toFixed(3)}`}
        </div>
      </div>

      <ResponsiveContainer width="100%" height={160}>
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis 
            dataKey="date" 
            tick={{ fill: 'var(--text-muted)', fontSize: 11 }} 
            axisLine={{ stroke: 'var(--border)' }} 
            tickLine={false} 
          />
          <YAxis 
            domain={[0, 1]} 
            ticks={[0, 0.2, 0.4, 0.6, 0.8, 1.0]} 
            tick={{ fill: 'var(--text-muted)', fontSize: 10 }} 
            axisLine={false} 
            tickLine={false} 
          />
          <ReferenceLine 
            y={0.3} 
            stroke="var(--warn)" 
            strokeDasharray="4 4" 
            label={{ value: 'Damage threshold', fill: 'var(--warn)', fontSize: 10, position: 'insideTopRight' }} 
          />
          <Area 
            type="monotone" 
            dataKey="ndvi" 
            stroke="var(--primary)" 
            strokeWidth={2} 
            fill="var(--primary)" 
            fillOpacity={0.15} 
            dot={{ fill: 'var(--primary)', strokeWidth: 2, r: 5 }} 
            activeDot={{ r: 7, fill: 'var(--primary)' }} 
          />
          <Tooltip 
            contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px', fontSize: 12 }} 
            labelStyle={{ color: 'var(--text-muted)' }} 
            formatter={(value) => [value.toFixed(3), 'NDVI']} 
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

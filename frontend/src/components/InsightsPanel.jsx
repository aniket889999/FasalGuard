import React, { useMemo } from 'react';
import { MapPin, Sprout, Shield, Zap } from './Icon';
import { formatINR, severityColor } from '../utils';
import { 
  PieChart as RechartsPieChart, Pie, Cell, Tooltip, ResponsiveContainer, 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend 
} from 'recharts';

export default function InsightsPanel({ plots = [], assessments = [] }) {
  
  // Crop metrics processing
  const cropData = useMemo(() => {
    const cropNames = Array.from(new Set(plots.map(p => p.crop_type.toLowerCase())));
    return cropNames.map(crop => {
      const cropPlots = plots.filter(p => p.crop_type.toLowerCase() === crop);
      const cropPlotIds = cropPlots.map(p => p.id);
      const cropAssessments = assessments.filter(a => cropPlotIds.includes(a.plot_id));
      const cropTriggered = cropAssessments.filter(a => a.triggered).length;
      const cropAvgLoss = cropAssessments.length > 0 ? (cropAssessments.reduce((sum, a) => sum + a.loss_pct, 0) / cropAssessments.length) * 100 : 0;
      const cropArea = cropPlots.reduce((sum, p) => sum + p.area_ha, 0);
      return {
        name: crop.charAt(0).toUpperCase() + crop.slice(1),
        area: cropArea,
        avgLoss: cropAvgLoss,
        triggered: cropTriggered
      };
    }).sort((a, b) => b.area - a.area);
  }, [plots, assessments]);

  // District metrics processing for BarChart
  const districtData = useMemo(() => {
    const districtNames = Array.from(new Set(plots.map(p => p.district)));
    return districtNames.map(dist => {
      const distPlots = plots.filter(p => p.district === dist);
      const distPlotIds = distPlots.map(p => p.id);
      const distAssessments = assessments.filter(a => distPlotIds.includes(a.plot_id));
      const distPayout = distAssessments.reduce((sum, a) => sum + (a.payout?.amount_inr || 0), 0);
      const distAvgLoss = distAssessments.length > 0 ? (distAssessments.reduce((sum, a) => sum + a.loss_pct, 0) / distAssessments.length) * 100 : 0;
      
      return {
        name: dist,
        avgLoss: parseFloat(distAvgLoss.toFixed(1)),
        payout: distPayout / 100000 // In Lakhs for chart readability
      };
    }).sort((a, b) => b.avgLoss - a.avgLoss);
  }, [plots, assessments]);

  // Colors for PieChart
  const COLORS = ['#10B981', '#0EA5E9', '#F59E0B', '#EF4444', '#8B5CF6'];

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[#1A1D24]/90 backdrop-blur-xl border border-white/10 p-3 rounded-xl shadow-2xl text-xs font-semibold">
          <p className="text-[var(--text-primary)] mb-1">{`${label || payload[0].name}`}</p>
          {payload.map((entry, index) => (
            <p key={`item-${index}`} style={{ color: entry.color }}>
              {entry.name}: {entry.name === 'Payout (Lakhs)' ? `₹${entry.value}L` : `${entry.value}`}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-full">
      
      {/* DISTRICT RISK BAR CHART */}
      <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-5 shadow-sm flex flex-col h-full min-h-[350px]">
        <div className="flex items-center justify-between mb-6 shrink-0">
          <div>
            <h3 className="text-sm font-extrabold text-[var(--text-primary)] flex items-center gap-2">
              <MapPin size={16} className="text-[var(--primary)]" />
              District Risk Analysis
            </h3>
            <p className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-wider mt-1">Average Loss vs Recommended Payouts</p>
          </div>
        </div>

        <div className="flex-1 w-full h-full min-h-[250px]">
          {districtData.length === 0 ? (
            <div className="flex items-center justify-center h-full text-sm text-[var(--text-faint)] font-medium">No district data available</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={districtData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 10, fontWeight: 600 }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" orientation="right" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'var(--bg-subtle)' }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 'bold', paddingTop: '10px' }} />
                <Bar yAxisId="left" dataKey="avgLoss" name="Avg Loss (%)" fill="var(--danger)" radius={[4, 4, 0, 0]} maxBarSize={40} />
                <Bar yAxisId="right" dataKey="payout" name="Payout (Lakhs)" fill="var(--primary)" radius={[4, 4, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* CROP DISTRIBUTION DONUT CHART */}
      <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-5 shadow-sm flex flex-col h-full min-h-[350px]">
        <div className="flex items-center justify-between mb-2 shrink-0">
          <div>
            <h3 className="text-sm font-extrabold text-[var(--text-primary)] flex items-center gap-2">
              <Sprout size={16} className="text-[var(--accent)]" />
              Crop Portfolio Distribution
            </h3>
            <p className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-wider mt-1">Total Enrolled Area (Hectares)</p>
          </div>
        </div>

        <div className="flex-1 w-full h-full min-h-[250px] relative">
          {cropData.length === 0 ? (
            <div className="flex items-center justify-center h-full text-sm text-[var(--text-faint)] font-medium">No crop data available</div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPieChart>
                  <Pie
                    data={cropData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="area"
                    stroke="none"
                    cornerRadius={8}
                  >
                    {cropData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </RechartsPieChart>
              </ResponsiveContainer>
              {/* Inner Donut Text */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-4">
                <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest">Total Area</span>
                <span className="text-2xl font-extrabold text-[var(--text-primary)] font-mono">
                  {cropData.reduce((sum, c) => sum + c.area, 0).toFixed(0)}<span className="text-sm text-[var(--text-muted)]">ha</span>
                </span>
              </div>
            </>
          )}
        </div>
        
        {/* Custom Legend */}
        {cropData.length > 0 && (
          <div className="grid grid-cols-2 gap-3 mt-4 shrink-0">
            {cropData.map((crop, idx) => (
              <div key={crop.name} className="flex items-center justify-between bg-[var(--bg-subtle)] px-3 py-2 rounded-lg border border-[var(--border)]">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                  <span className="text-[11px] font-bold text-[var(--text-secondary)]">{crop.name}</span>
                </div>
                <span className="text-[11px] font-bold text-[var(--text-primary)] font-mono">{crop.area.toFixed(1)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}

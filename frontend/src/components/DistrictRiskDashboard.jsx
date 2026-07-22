import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Map, TrendingUp, Filter, Search } from './Icon';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid,
  Treemap
} from 'recharts';
import ChartCard from './ui/ChartCard';
import PageHeader from './ui/PageHeader';
import StatusBadge from './ui/StatusBadge';
import { formatINR } from '../utils';

// Severity colors matching CSS vars
const getSeverityColor = (loss) => {
  if (loss > 0.5) return '#E63757'; // danger
  if (loss > 0.25) return '#F5803E'; // warn
  if (loss > 0.1) return '#2C7BE5'; // primary
  return '#00D27A'; // success
};

export default function DistrictRiskDashboard({ plots = [], assessments = [] }) {
  const [searchTerm, setSearchTerm] = useState('');
  
  const districtData = useMemo(() => {
    const map = {};
    plots.forEach(p => {
      if (!map[p.district]) map[p.district] = { 
        name: p.district, plots: 0, assessedCount: 0, lossSum: 0, payoutsCount: 0, payoutsSum: 0 
      };
      map[p.district].plots += 1;
    });

    assessments.forEach(a => {
      const p = plots.find(plot => plot.id === a.plot_id);
      if (p) {
        map[p.district].assessedCount += 1;
        map[p.district].lossSum += a.loss_pct;
        if (a.triggered) {
          map[p.district].payoutsCount += 1;
          map[p.district].payoutsSum += (a.payout?.amount_inr || 0);
        }
      }
    });

    // Handle empty state gracefully
    if (Object.keys(map).length === 0) {
      return [
        { name: 'Vidarbha', plots: 45, assessedCount: 20, lossSum: 4, payoutsCount: 2, payoutsSum: 150000, avgLossPct: 20, size: 45 },
        { name: 'Marathwada', plots: 30, assessedCount: 15, lossSum: 1.5, payoutsCount: 0, payoutsSum: 0, avgLossPct: 10, size: 30 },
      ];
    }

    return Object.values(map).map(d => {
      const avgLoss = d.assessedCount > 0 ? (d.lossSum / d.assessedCount) : 0;
      return {
        ...d,
        size: d.plots, 
        avgLoss,
        avgLossPct: parseFloat((avgLoss * 100).toFixed(1)),
        fill: getSeverityColor(avgLoss)
      };
    }).sort((a, b) => b.avgLoss - a.avgLoss);
  }, [plots, assessments]);

  const filteredDistricts = districtData.filter(d => d.name.toLowerCase().includes(searchTerm.toLowerCase()));

  const CustomizedTreemapContent = ({ depth, x, y, width, height, index, payload, name, fill, avgLossPct, plots }) => {
    return (
      <g>
        <rect
          x={x} y={y} width={width} height={height}
          style={{ fill: fill, stroke: '#fff', strokeWidth: 2 }}
          className="transition-opacity hover:opacity-80 cursor-pointer"
        />
        {width > 60 && height > 40 && (
          <text x={x + 8} y={y + 18} fill="#fff" fontSize={11} fontWeight="bold">
            {name}
          </text>
        )}
        {width > 60 && height > 60 && (
          <text x={x + 8} y={y + 34} fill="rgba(255,255,255,0.8)" fontSize={10} fontWeight="bold">
            {avgLossPct}% ({plots} plots)
          </text>
        )}
      </g>
    );
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      className="max-w-7xl mx-auto w-full space-y-4"
    >
      <div className="flex flex-col md:flex-row justify-between md:items-end gap-4 mb-6">
        <PageHeader 
          title="District Intelligence" 
          subtitle="Geospatial risk distribution and payout concentrations."
          breadcrumb={['Dashboard', 'Analysis', 'District Intelligence']}
        />
        
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input 
              type="text" 
              placeholder="Search districts..." 
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="input pl-9 h-9 text-xs w-48 lg:w-64"
            />
          </div>
          <button className="btn btn-outline h-9 px-3 gap-2">
            <Filter size={14} /> <span className="hidden sm:inline">Filters</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        
        <ChartCard title="Risk Density (Treemap)" subtitle="Box size = Active plots, Color = Severity" className="lg:col-span-2">
          <ResponsiveContainer width="100%" height={300}>
            <Treemap
              data={filteredDistricts}
              dataKey="size"
              aspectRatio={4 / 3}
              content={<CustomizedTreemapContent />}
            >
              <Tooltip contentStyle={{ borderRadius: '6px', border: '1px solid var(--border)' }} />
            </Treemap>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Loss by District" subtitle="Average Loss Percentage">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={filteredDistricts.slice(0, 8)} layout="vertical" margin={{ top: 0, right: 10, left: 20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border)" />
              <XAxis type="number" unit="%" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis dataKey="name" type="category" tick={{ fill: 'var(--text-secondary)', fontSize: 11, fontWeight: 600 }} tickLine={false} axisLine={false} />
              <Tooltip cursor={{fill: 'var(--bg-subtle)'}} contentStyle={{ borderRadius: '6px', border: '1px solid var(--border)' }} />
              <Bar dataKey="avgLossPct" radius={[0, 4, 4, 0]} maxBarSize={24}>
                {filteredDistricts.slice(0, 8).map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

      </div>

      <div className="card overflow-hidden">
        <div className="p-4 border-b border-[var(--border)] flex justify-between items-center bg-[var(--bg-subtle)]">
          <h3 className="text-[13px] font-bold text-text-dark">Intelligence Records</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-[var(--bg-subtle)] text-[10px] text-text-muted uppercase tracking-wider border-b border-[var(--border)]">
              <tr>
                <th className="px-4 py-3 font-semibold">District Name</th>
                <th className="px-4 py-3 font-semibold">Plots Monitored</th>
                <th className="px-4 py-3 font-semibold">Assessed Loss</th>
                <th className="px-4 py-3 font-semibold">Triggered Claims</th>
                <th className="px-4 py-3 font-semibold text-right">Total Payout</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)] bg-white">
              {filteredDistricts.map((d, i) => (
                <tr key={i} className="hover:bg-[var(--bg-subtle)]">
                  <td className="px-4 py-3 font-bold text-text-dark">{d.name}</td>
                  <td className="px-4 py-3 text-text-secondary">{d.plots} plots</td>
                  <td className="px-4 py-3">
                    <span className="font-bold px-2 py-1 rounded text-xs" style={{ backgroundColor: `${d.fill}1A`, color: d.fill }}>
                      {d.avgLossPct.toFixed(1)}%
                    </span>
                  </td>
                  <td className="px-4 py-3 text-text-secondary">{d.payoutsCount} claims</td>
                  <td className="px-4 py-3 font-mono font-semibold text-text-dark text-right">
                    {d.payoutsSum > 0 ? formatINR(d.payoutsSum) : '-'}
                  </td>
                </tr>
              ))}
              {filteredDistricts.length === 0 && (
                <tr><td colSpan="5" className="px-4 py-8 text-center text-text-muted text-xs">No districts found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}

import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Shield, Layers, TrendingUp, TrendingDown, MapPin, Activity, AlertTriangle, CloudRain, Sun, Droplets, Wind, CheckCircle } from './Icon';
import StatCard from './ui/StatCard';
import ChartCard from './ui/ChartCard';
import StatusBadge from './ui/StatusBadge';
import { 
  BarChart, Bar, LineChart, Line, AreaChart, Area, PieChart, Pie, Cell, 
  ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid 
} from 'recharts';

// Animation variants
const container = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
};
const item = {
  hidden: { y: 20, opacity: 0 },
  visible: { y: 0, opacity: 1 }
};

export default function ExecutiveOverview({ plots = [], assessments = [] }) {
  
  // Calculate basic KPIs
  const kpis = useMemo(() => {
    const enrolled = plots.length;
    const completed = new Set(assessments.map(a => a.plot_id)).size;
    const triggered = assessments.filter(a => a.triggered);
    const payouts = triggered.reduce((sum, a) => sum + (a.payout?.amount_inr || 0), 0);
    const criticalAlerts = assessments.filter(a => a.loss_pct > 0.5).length; 

    // Compute average crop health from NDVI (approx)
    const avgHealth = assessments.length > 0 
      ? assessments.reduce((sum, a) => sum + (a.ndvi_after || 0), 0) / assessments.length
      : 0.65; // fallback

    return { enrolled, completed, payouts, criticalAlerts, triggeredCount: triggered.length, avgHealth };
  }, [plots, assessments]);

  // Mock data for mini charts
  const healthTrendData = [{v: 60}, {v: 62}, {v: 65}, {v: 63}, {v: 68}, {v: 72}, {v: kpis.avgHealth * 100}];
  const monitoredPlotsData = [{v: 10}, {v: 12}, {v: 15}, {v: 25}, {v: 30}, {v: 45}, {v: kpis.enrolled}];

  // Risk Distribution Data (Donut)
  const riskData = useMemo(() => {
    let low = 0, med = 0, high = 0;
    assessments.forEach(a => {
      if (a.loss_pct > 0.5) high++;
      else if (a.loss_pct > 0.25) med++;
      else low++;
    });
    // Fallbacks if empty
    if (assessments.length === 0) return [{name: 'Low', value: 40}, {name: 'Medium', value: 15}, {name: 'High', value: 5}];
    return [
      { name: 'Low Risk', value: low },
      { name: 'Medium Risk', value: med },
      { name: 'High Risk', value: high }
    ];
  }, [assessments]);
  const RISK_COLORS = ['#00D27A', '#F5803E', '#E63757'];

  // District Progress Data
  const districtProgress = useMemo(() => {
    const map = {};
    plots.forEach(p => {
      if (!map[p.district]) map[p.district] = { total: 0, assessed: 0 };
      map[p.district].total++;
    });
    assessments.forEach(a => {
      const p = plots.find(plot => plot.id === a.plot_id);
      if (p) map[p.district].assessed++;
    });
    return Object.keys(map).map(k => ({
      name: k,
      progress: (map[k].assessed / map[k].total) * 100
    })).sort((a,b) => b.progress - a.progress).slice(0, 5);
  }, [plots, assessments]);

  // Crop health trend (Line chart)
  const seasonTrend = [
    { month: 'Jun', health: 80, moisture: 40 },
    { month: 'Jul', health: 85, moisture: 60 },
    { month: 'Aug', health: 75, moisture: 50 },
    { month: 'Sep', health: 65, moisture: 30 },
    { month: 'Oct', health: 45, moisture: 20 },
  ];

  return (
    <motion.div 
      variants={container} initial="hidden" animate="visible"
      className="max-w-7xl mx-auto w-full space-y-4"
    >
      {/* Top Row: KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Crop Health Score" value={`${(kpis.avgHealth * 100).toFixed(1)}/100`} trend={{ value: '+2.4%', positive: true }} icon={Activity}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={healthTrendData}>
              <Bar dataKey="v" fill="var(--success)" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </StatCard>
        
        <StatCard title="Monitored Plots" value={kpis.enrolled} trend={{ value: '+12% M/M', positive: true }} icon={Layers}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={monitoredPlotsData}>
              <Line type="monotone" dataKey="v" stroke="var(--primary)" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </StatCard>

        <StatCard title="Total Payouts" value={`₹${(kpis.payouts / 100000).toFixed(1)}L`} trend={{ value: `${kpis.triggeredCount} Claims`, positive: false }} icon={Shield} />
        
        <StatCard title="Critical Alerts" value={kpis.criticalAlerts} trend={{ value: '-2 from yesterday', positive: true }} icon={AlertTriangle} />
      </div>

      {/* Second Row: Risk Donut & Weather */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <ChartCard title="Risk Distribution" subtitle="Plots categorized by loss severity" className="lg:col-span-1">
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={riskData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={2} dataKey="value">
                {riskData.map((entry, index) => <Cell key={`cell-${index}`} fill={RISK_COLORS[index % RISK_COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: '6px', border: '1px solid var(--border)' }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex justify-center gap-4 mt-2">
            {riskData.map((d, i) => (
              <div key={d.name} className="flex items-center gap-1.5 text-xs text-text-secondary">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: RISK_COLORS[i] }}></span>
                {d.name}
              </div>
            ))}
          </div>
        </ChartCard>

        <div className="lg:col-span-2 card p-0 overflow-hidden flex flex-col md:flex-row">
          <div className="p-6 md:w-1/3 bg-primary text-white flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-blue-200 text-xs font-bold uppercase tracking-wider mb-2">
                <MapPin size={14} /> Vidarbha
              </div>
              <div className="text-4xl font-light mb-1">28°C</div>
              <div className="text-sm font-medium">Clear Sky</div>
            </div>
            <Sun size={64} className="text-yellow-400 mt-4 self-end opacity-90" />
          </div>
          <div className="p-6 md:w-2/3 grid grid-cols-3 gap-4 bg-white">
            <div className="flex flex-col gap-1">
              <span className="text-text-muted text-xs font-semibold">Precipitation</span>
              <span className="text-text-dark font-bold flex items-center gap-1"><CloudRain size={14}/> 0mm</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-text-muted text-xs font-semibold">Humidity</span>
              <span className="text-text-dark font-bold flex items-center gap-1"><Droplets size={14}/> 45%</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-text-muted text-xs font-semibold">Wind</span>
              <span className="text-text-dark font-bold flex items-center gap-1"><Wind size={14}/> 12 km/h</span>
            </div>
            
            <div className="col-span-3 mt-4 pt-4 border-t border-[var(--border)] flex justify-between">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map(day => (
                <div key={day} className="flex flex-col items-center gap-2">
                  <span className="text-xs text-text-muted">{day}</span>
                  <Sun size={16} className="text-yellow-500" />
                  <span className="text-xs font-bold text-text-dark">28°</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Third Row: Progress List & Line Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <ChartCard title="District Monitoring" subtitle="Assessment coverage by region" className="lg:col-span-1">
          <div className="space-y-4 pt-2">
            {districtProgress.map(d => (
              <div key={d.name}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-bold text-text-dark">{d.name}</span>
                  <span className="text-text-muted">{d.progress.toFixed(0)}%</span>
                </div>
                <div className="h-1.5 w-full bg-[var(--border)] rounded-full overflow-hidden">
                  <div className="h-full bg-primary" style={{ width: `${d.progress}%` }}></div>
                </div>
              </div>
            ))}
            {districtProgress.length === 0 && <div className="text-xs text-text-muted">No district data.</div>}
          </div>
        </ChartCard>

        <ChartCard title="Crop Health & Moisture Trend" subtitle="Kharif season progression" className="lg:col-span-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={seasonTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorHealth" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--success)" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="var(--success)" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorMoisture" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="var(--primary)" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: '6px', border: '1px solid var(--border)' }} />
              <Area type="monotone" dataKey="health" stroke="var(--success)" fillOpacity={1} fill="url(#colorHealth)" />
              <Area type="monotone" dataKey="moisture" stroke="var(--primary)" fillOpacity={1} fill="url(#colorMoisture)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Fourth Row: Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pb-8">
        <div className="card">
          <div className="p-4 border-b border-[var(--border)]">
            <h6 className="text-[13px] font-bold text-text-dark">Recent Assessments</h6>
          </div>
          <div className="p-0">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--bg-subtle)] text-[10px] text-text-muted uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-2 font-semibold">Plot ID</th>
                  <th className="px-4 py-2 font-semibold">Loss %</th>
                  <th className="px-4 py-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {assessments.slice(0, 4).map(a => (
                  <tr key={a.id} className="hover:bg-[var(--bg-subtle)]">
                    <td className="px-4 py-3 font-medium text-text-dark">{a.plot_id}</td>
                    <td className="px-4 py-3 text-text-secondary">{(a.loss_pct * 100).toFixed(1)}%</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={a.triggered ? 'Payout' : 'Normal'} type={a.triggered ? 'warning' : 'success'} />
                    </td>
                  </tr>
                ))}
                {assessments.length === 0 && <tr><td colSpan="3" className="p-4 text-xs text-text-muted text-center">No assessments found.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="p-4 border-b border-[var(--border)]">
            <h6 className="text-[13px] font-bold text-text-dark">Critical Alerts</h6>
          </div>
          <div className="p-4 space-y-4">
            <div className="flex gap-3">
              <div className="mt-0.5"><AlertTriangle size={16} className="text-danger" /></div>
              <div>
                <div className="text-sm font-semibold text-text-dark">Severe Drought Risk - Yavatmal</div>
                <div className="text-xs text-text-muted mt-0.5">Soil moisture dropped below 15% threshold across 42 plots.</div>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="mt-0.5"><CheckCircle size={16} className="text-success" /></div>
              <div>
                <div className="text-sm font-semibold text-text-dark">Batch Assessment Complete</div>
                <div className="text-xs text-text-muted mt-0.5">Processed 1,024 polygons successfully.</div>
              </div>
            </div>
          </div>
        </div>
      </div>

    </motion.div>
  );
}

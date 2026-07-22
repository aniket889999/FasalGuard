import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Info } from './Icon';
import { AreaChart, Area, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: { y: 0, opacity: 1 }
};

const SeasonTimeline = ({ assessments }) => {
  const [sliderIndex, setSliderIndex] = useState(4); // Default to October

  const timelineData = useMemo(() => {
    // We generate an estimated seasonal progression if historical monthly data isn't directly available.
    // We use the averages from available assessments to scale the curve.
    let avgBefore = 0.7;
    let avgAfter = 0.4;
    
    if (assessments && assessments.length > 0) {
      const sumBefore = assessments.reduce((sum, a) => sum + a.ndvi_before, 0);
      const sumAfter = assessments.reduce((sum, a) => sum + a.ndvi_after, 0);
      avgBefore = sumBefore / assessments.length;
      avgAfter = sumAfter / assessments.length;
    }

    // Typical Kharif season NDVI curve (Estimated)
    return [
      { month: 'June', ndvi: avgBefore * 0.4, stage: 'Planting / Early Growth', label: 'Healthy Vegetation', color: 'var(--success)' },
      { month: 'July', ndvi: avgBefore * 0.8, stage: 'Vegetative Growth', label: 'Healthy Vegetation', color: 'var(--success)' },
      { month: 'August', ndvi: avgBefore, stage: 'Peak Biomass', label: 'Healthy Vegetation', color: 'var(--success)' },
      { month: 'September', ndvi: avgBefore - ((avgBefore - avgAfter) * 0.5), stage: 'Reproductive / Early Stress', label: 'Stress Begins', color: 'var(--warn)' },
      { month: 'October', ndvi: avgAfter, stage: 'Senescence / Harvest', label: avgAfter < 0.4 ? 'Severe Decline' : 'Harvest Window', color: avgAfter < 0.4 ? 'var(--danger)' : 'var(--primary)' }
    ];
  }, [assessments]);

  const currentMonthData = timelineData[sliderIndex];

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="p-4 md:p-8 max-w-6xl mx-auto w-full space-y-6"
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-[var(--bg-card)] p-6 md:p-8 rounded-2xl border border-[var(--border)] shadow-sm relative overflow-hidden gap-4 shrink-0">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-[var(--primary)]" />
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-[var(--text-primary)] tracking-tight flex items-center gap-3">
            <Calendar className="text-emerald-500" size={32} />
            Seasonal NDVI Progression
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-2 flex items-center gap-2 max-w-xl leading-relaxed">
            Vegetation index evolution throughout the Kharif season across the entire portfolio.
            <span className="bg-[var(--bg-subtle)] border border-[var(--border)] px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider flex items-center gap-1 text-[var(--text-muted)]">
              <Info size={12} /> Model Estimate
            </span>
          </p>
        </div>
      </div>

      <motion.div variants={itemVariants} className="bg-[var(--bg-card)] p-6 md:p-8 rounded-2xl border border-[var(--border)] shadow-sm">
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          <div className="w-full lg:w-2/3">
            <div className="h-72 w-full bg-[var(--bg-subtle)] border border-[var(--border)] rounded-xl p-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={timelineData} margin={{ top: 20, right: 20, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorNdvi" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="var(--primary)" stopOpacity={0.05}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="month" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--text-muted)" fontSize={12} domain={[0, 1]} tickLine={false} axisLine={false} />
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)', borderRadius: '12px', color: 'var(--text-primary)', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    itemStyle={{ color: 'var(--primary)', fontWeight: 'bold' }}
                  />
                  <ReferenceLine x={currentMonthData.month} stroke="var(--text-primary)" strokeDasharray="3 3" />
                  <Area type="monotone" dataKey="ndvi" stroke="var(--primary)" strokeWidth={3} fillOpacity={1} fill="url(#colorNdvi)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            
            <div className="mt-8 px-4 md:px-8">
              <div className="relative w-full">
                <input 
                  type="range" 
                  min="0" 
                  max="4" 
                  value={sliderIndex} 
                  onChange={(e) => setSliderIndex(parseInt(e.target.value))}
                  className="w-full accent-[var(--primary)] h-2 bg-[var(--bg-subtle)] rounded-lg appearance-none cursor-pointer"
                />
              </div>
              <div className="flex justify-between text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mt-3 px-1">
                {timelineData.map((d, i) => (
                  <span key={d.month} className={`cursor-pointer transition-colors ${i === sliderIndex ? 'text-[var(--primary)]' : 'hover:text-[var(--text-primary)]'}`} onClick={() => setSliderIndex(i)}>
                    {d.month.substring(0, 3)}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="w-full lg:w-1/3 bg-[var(--bg-subtle)] p-8 rounded-xl border border-[var(--border)] flex flex-col justify-center min-h-[360px]">
            <div className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-2 flex items-center gap-2">
              <Calendar size={14} className="text-[var(--primary)]" /> Selected Timeline Phase
            </div>
            <h3 className="text-4xl font-extrabold text-[var(--text-primary)] tracking-tight">{currentMonthData.month}</h3>
            
            <div className="mt-8 space-y-6">
              <div className="bg-[var(--bg-card)] p-4 rounded-xl border border-[var(--border)] shadow-sm flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Average NDVI</div>
                  <div className="text-2xl font-mono font-extrabold text-[var(--primary)] mt-1">{currentMonthData.ndvi.toFixed(3)}</div>
                </div>
                <div className="h-12 w-12 rounded-full border-4 flex items-center justify-center text-xs font-bold" style={{ borderColor: currentMonthData.color, color: currentMonthData.color }}>
                  {(currentMonthData.ndvi * 100).toFixed(0)}%
                </div>
              </div>
              
              <div>
                <div className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">Phenological Stage</div>
                <div className="text-sm font-bold text-[var(--text-primary)] bg-[var(--bg-card)] border border-[var(--border)] px-4 py-2.5 rounded-lg">
                  {currentMonthData.stage}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">Vegetation Status</div>
                <div 
                  className="text-sm font-bold px-4 py-2.5 rounded-lg border flex items-center gap-2"
                  style={{ 
                    backgroundColor: `${currentMonthData.color}15`, 
                    color: currentMonthData.color,
                    borderColor: `${currentMonthData.color}30`
                  }}
                >
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: currentMonthData.color }} />
                  {currentMonthData.label}
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default SeasonTimeline;

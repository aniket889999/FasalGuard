import React, { useState, useEffect } from 'react';
import { Layers, Play, CheckCircle, AlertTriangle, Activity, Database, Server, RefreshCw } from './Icon';

import { createBatchAssessment } from '../api';

const BatchAssessmentPage = ({ toast }) => {
  const [district, setDistrict] = useState('Vidarbha');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    let interval;
    if (loading) {
      setLogs(['[SYSTEM] Initializing cluster nodes...', '[SYSTEM] Allocating GPU resources for SAR model...']);
      let step = 0;
      const phrases = [
        '[WORKER-1] Fetching boundary polygons for region...',
        '[WORKER-2] Authenticating Copernicus Sentinel API...',
        '[WORKER-1] Downloading GeoTIFF granules...',
        '[WORKER-3] Computing NDVI/NDWI deltas...',
        '[WORKER-2] Assessing structural damage heuristics...',
        '[SYSTEM] Aggregating block-level payout calculations...',
        '[SYSTEM] Finalizing assessment batch...'
      ];
      interval = setInterval(() => {
        if (step < phrases.length) {
          setLogs(prev => [...prev, phrases[step]]);
          step++;
        }
      }, 800);
    }
    return () => clearInterval(interval);
  }, [loading]);

  const handleBatch = async () => {
    setLoading(true);
    setResult(null);
    try {
      const data = await createBatchAssessment({ district });
      setResult(data);
      if (toast) toast.success(`Batch assessment completed for ${district}`);
    } catch (err) {
      console.error(err);
      setLogs(prev => [...prev, '[ERROR] Engine execution failed: ' + (err.response?.data?.detail || err.message)]);
      if (toast) toast.error("Batch engine execution failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1200px] mx-auto p-4 md:p-8 font-sans h-full overflow-y-auto">
      
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-[var(--bg-card)] p-6 md:p-8 rounded-2xl border border-[var(--border)] shadow-sm relative overflow-hidden gap-4 shrink-0">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[var(--primary)] via-[var(--accent)] to-[var(--primary-glow)]" />
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-[var(--text-primary)] tracking-tight flex items-center gap-3">
            <Layers className="text-[var(--primary)]" size={32} />
            Batch Assessment Engine
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-2 max-w-xl leading-relaxed">
            Run large-scale automated district assessments. Triggers satellite evidence extraction for all eligible plots.
          </p>
        </div>
        <div className="flex items-center gap-3 bg-[var(--bg-subtle)] border border-[var(--border)] rounded-lg p-2 px-4 shadow-inner">
          <Server size={14} className="text-[var(--text-muted)]" />
          <div className="flex flex-col">
            <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider">Engine Status</span>
            <span className="text-sm font-bold text-[var(--success)] flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--success)] animate-pulse" /> Ready
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Configuration Panel */}
        <div className="bg-[var(--bg-card)] p-6 md:p-8 rounded-2xl border border-[var(--border)] shadow-sm lg:col-span-1 flex flex-col h-full">
          <h3 className="text-lg font-bold text-[var(--text-primary)] mb-6 flex items-center gap-2">
            <Database size={18} className="text-[var(--primary)]" /> Target Configuration
          </h3>
          
          <div className="flex flex-col gap-4 flex-1">
            <div className="flex-1 w-full">
              <label className="block text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider mb-2">Target District</label>
              <select 
                value={district}
                onChange={e => setDistrict(e.target.value)}
                disabled={loading}
                className="input w-full h-12 text-sm font-semibold disabled:opacity-50"
              >
                <option value="Vidarbha">Vidarbha (24,105 plots)</option>
                <option value="Marathwada">Marathwada (18,432 plots)</option>
                <option value="Nashik">Nashik (12,890 plots)</option>
              </select>
            </div>

            <div className="p-4 bg-[var(--bg-subtle)] rounded-xl border border-[var(--border)] mb-4">
              <div className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-2">Job Estimates</div>
              <div className="flex justify-between items-center text-xs mb-1">
                <span className="text-[var(--text-secondary)]">Compute Time</span>
                <span className="font-mono font-bold text-[var(--text-primary)]">~2.4 mins</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-[var(--text-secondary)]">API Credits Required</span>
                <span className="font-mono font-bold text-[var(--text-primary)]">450 units</span>
              </div>
            </div>

            <button 
              onClick={handleBatch}
              disabled={loading}
              className="btn btn-primary h-12 w-full text-sm shadow-[var(--shadow-primary)] disabled:opacity-50 flex items-center justify-center gap-2 mt-auto"
            >
              {loading ? <RefreshCw size={18} className="animate-spin" /> : <Play size={18} />}
              {loading ? 'Processing Engine...' : 'Execute Pipeline'}
            </button>
          </div>
        </div>

        {/* Console / Output Panel */}
        <div className="bg-[#0D1117] p-6 rounded-2xl border border-[#30363D] shadow-inner lg:col-span-2 flex flex-col min-h-[300px]">
          <div className="flex items-center justify-between border-b border-[#30363D] pb-3 mb-3 shrink-0">
            <h3 className="text-xs font-bold text-[#8B949E] uppercase tracking-wider flex items-center gap-2">
              <Activity size={14} /> Execution Console
            </h3>
            {loading && <span className="flex h-2 w-2"><span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-blue-400 opacity-75"></span><span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span></span>}
          </div>
          
          <div className="flex-1 overflow-y-auto font-mono text-xs text-[#E6EDF3] space-y-1.5 custom-scrollbar pb-4">
            {!loading && !result && logs.length === 0 && (
              <div className="text-[#8B949E] italic text-center mt-12 select-none">
                Waiting for pipeline trigger...
              </div>
            )}
            {logs.map((log, index) => (
              <div key={index} className="flex gap-3">
                <span className="text-[#8B949E] shrink-0">{new Date().toISOString().substring(11, 19)}</span>
                <span className={`${log.includes('[ERROR]') ? 'text-red-400' : log.includes('Finalizing') ? 'text-green-400 font-bold' : ''}`}>
                  {log}
                </span>
              </div>
            ))}
            {loading && (
              <div className="flex gap-3 mt-1">
                <span className="text-[#8B949E] shrink-0">{new Date().toISOString().substring(11, 19)}</span>
                <span className="animate-pulse">_</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {result && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-2">
          <div className="bg-[var(--bg-card)] p-6 rounded-2xl border border-[var(--border)] shadow-sm flex flex-col items-center justify-center text-center gap-2 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-[var(--primary)]" />
            <div className="p-3 bg-[var(--primary-soft)] text-[var(--primary)] rounded-xl mt-2">
              <Layers size={24} />
            </div>
            <h4 className="text-xs text-[var(--text-muted)] font-bold uppercase tracking-wider mt-2">Plots Processed</h4>
            <span className="text-4xl font-extrabold text-[var(--text-primary)]">{result.plots_processed}</span>
          </div>

          <div className="bg-[var(--bg-card)] p-6 rounded-2xl border border-[var(--border)] shadow-sm flex flex-col items-center justify-center text-center gap-2 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-[var(--success)]" />
            <div className="p-3 bg-[var(--success-soft)] text-[var(--success)] rounded-xl mt-2">
              <CheckCircle size={24} />
            </div>
            <h4 className="text-xs text-[var(--text-muted)] font-bold uppercase tracking-wider mt-2">Payouts Recommended</h4>
            <span className="text-4xl font-extrabold text-[var(--text-primary)]">{result.payouts_recommended}</span>
            <span className="text-sm font-bold text-[var(--success)] bg-[var(--success-soft)] px-3 py-1 rounded-full border border-[var(--success)]/20 mt-1">
              ₹{result.total_recommended_amount.toLocaleString()} Total
            </span>
          </div>

          <div className="bg-[var(--bg-card)] p-6 rounded-2xl border border-[var(--border)] shadow-sm flex flex-col items-center justify-center text-center gap-2 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-[var(--danger)]" />
            <div className="p-3 bg-[var(--danger-soft)] text-[var(--danger)] rounded-xl mt-2">
              <AlertTriangle size={24} />
            </div>
            <h4 className="text-xs text-[var(--text-muted)] font-bold uppercase tracking-wider mt-2">Failed Operations</h4>
            <span className="text-4xl font-extrabold text-[var(--text-primary)]">{result.failed}</span>
            {result.failed === 0 && (
              <span className="text-xs font-bold text-[var(--success)]">100% Success Rate</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default BatchAssessmentPage;

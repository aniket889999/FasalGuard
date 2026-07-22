import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, AlertTriangle, CheckCircle, Info, Zap, ChevronDown, ChevronUp, FileText } from './Icon';

const NotificationCenter = ({ activities = [] }) => {
  const [expanded, setExpanded] = useState({});

  const toggleExpand = (id) => {
    setExpanded(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const getIcon = (severity) => {
    switch (severity) {
      case 'danger': return <AlertTriangle size={18} className="text-[var(--danger)]" />;
      case 'warning': return <Zap size={18} className="text-[var(--orange)]" />;
      case 'success': return <CheckCircle size={18} className="text-[var(--success)]" />;
      default: return <Info size={18} className="text-[var(--primary)]" />;
    }
  };

  const getBadgeClass = (severity) => {
    switch (severity) {
      case 'danger': return 'bg-[var(--danger-soft)] text-[var(--danger)] border-[var(--danger)]/20';
      case 'warning': return 'bg-orange-500/10 text-[var(--orange)] border-orange-500/20';
      case 'success': return 'bg-[var(--success-soft)] text-[var(--success)] border-[var(--success)]/20';
      default: return 'bg-[var(--primary-soft)] text-[var(--primary)] border-[var(--primary)]/20';
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto w-full space-y-6">
      
      {/* Header section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-[var(--bg-card)] p-6 rounded-2xl border border-[var(--border)] shadow-sm relative overflow-hidden gap-4">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[var(--danger)] via-[var(--orange)] to-[var(--warn)]" />
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Bell className="text-[var(--danger)]" size={24} />
            Activity Center & Audit Logs
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            System events, batch processing results, risk alerts, and audit trails.
          </p>
        </div>
        <div className="bg-[var(--danger-soft)] border border-[var(--danger)] text-[var(--danger)] font-bold text-xs px-3 py-1.5 rounded-lg flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--danger)] opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--danger)]"></span>
          </span>
          {activities.filter(a => a.severity === 'danger' || a.severity === 'warning').length} Critical Unread
        </div>
      </div>

      <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border)] shadow-sm overflow-hidden">
        {activities.length === 0 ? (
          <div className="p-16 flex flex-col items-center justify-center text-center">
            <Bell size={48} className="text-[var(--text-muted)] mb-4 opacity-50" />
            <h3 className="text-lg font-bold text-[var(--text-primary)]">All Caught Up!</h3>
            <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-xs">
              No new notifications or audit logs available at this time.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {activities.map((activity, index) => (
              <motion.div 
                key={activity.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="hover:bg-[var(--bg-subtle)] transition-colors group"
              >
                <div 
                  className="flex items-start justify-between cursor-pointer select-none p-5"
                  onClick={() => toggleExpand(activity.id)}
                >
                  <div className="flex items-start gap-4 flex-1">
                    <div className="mt-1 bg-[var(--bg-card)] border border-[var(--border)] p-2 rounded-xl shadow-sm group-hover:border-[var(--border-strong)] transition-colors">
                      {getIcon(activity.severity)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border tracking-wider ${getBadgeClass(activity.severity)}`}>
                          {activity.severity === 'danger' ? 'Critical Alert' : activity.severity}
                        </span>
                        <span className="text-xs text-[var(--text-muted)] font-mono flex items-center gap-1">
                          <Clock size={12} />
                          {new Date(activity.created_at).toLocaleString()}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-[var(--text-primary)] leading-relaxed pr-4">
                        {activity.message}
                      </h4>
                    </div>
                  </div>
                  <div className="text-[var(--text-muted)] p-2 bg-[var(--bg-subtle)] group-hover:bg-[var(--bg-card)] border border-[var(--border)] rounded-lg transition-colors">
                    {expanded[activity.id] ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </div>
                </div>

                <AnimatePresence>
                  {expanded[activity.id] && (
                    <motion.div 
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="mb-5 mx-5 ml-14 p-4 bg-[var(--bg-card2)] rounded-xl border border-[var(--border)] shadow-inner">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)] mb-3 uppercase tracking-wider">
                          <FileText size={14} className="text-[var(--accent)]" />
                          Event Telemetry Payload
                        </div>
                        {activity.metadata_json ? (
                          <pre className="text-[11px] text-[var(--text-secondary)] font-mono overflow-x-auto whitespace-pre-wrap bg-[var(--bg-card)] border border-[var(--border-soft)] p-3 rounded-lg custom-scrollbar">
                            {activity.metadata_json}
                          </pre>
                        ) : (
                          <div className="text-[11px] text-[var(--text-muted)] italic bg-[var(--bg-card)] border border-[var(--border-soft)] p-3 rounded-lg text-center">
                            No additional telemetry payload available for this event.
                          </div>
                        )}
                        <div className="mt-4 flex flex-wrap gap-4 text-[10px] text-[var(--text-muted)] font-mono uppercase font-bold">
                          <div className="flex flex-col gap-1">
                            <span className="text-[var(--text-faint)]">Event ID</span>
                            <span className="bg-[var(--bg-card)] px-2 py-1 rounded border border-[var(--border-soft)]">{activity.id}</span>
                          </div>
                          <div className="flex flex-col gap-1">
                            <span className="text-[var(--text-faint)]">Source Service</span>
                            <span className="bg-[var(--bg-card)] px-2 py-1 rounded border border-[var(--border-soft)]">{activity.activity_type}</span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// Local Clock icon since it might not be imported in NotificationCenter
const Clock = ({ size = 24, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline>
  </svg>
)

export default NotificationCenter;

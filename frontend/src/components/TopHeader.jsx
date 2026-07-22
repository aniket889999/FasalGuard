import React from 'react';
import { 
  Menu, Search, Bell, CheckCircle, Plus, 
  CloudRain, Satellite, Activity, ChevronRight, Hash, Command
} from './Icon';

export default function TopHeader({ title, subtitle, user, setShowAddModal, onMenuClick, unreadAlertsCount }) {
  return (
    <header className="h-16 bg-[var(--bg-surface)] border-b border-[var(--border)] px-4 lg:px-6 flex items-center justify-between shrink-0 z-20 sticky top-0 shadow-sm backdrop-blur-xl bg-[var(--bg-surface)]/90">
      
      {/* LEFT SECTION: Mobile Toggle & Breadcrumbs */}
      <div className="flex items-center gap-4">
        <button 
          onClick={onMenuClick}
          className="md:hidden text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors p-1"
        >
          <Menu size={20} />
        </button>
        
        <div className="hidden md:flex items-center gap-2 text-sm font-semibold">
          <div className="flex items-center gap-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors">
            <div className="w-6 h-6 rounded bg-[var(--bg-card2)] border border-[var(--border)] flex items-center justify-center shadow-sm">
              <span className="text-[10px] font-extrabold text-[var(--text-primary)]">FG</span>
            </div>
            <span>FasalGuard Org</span>
          </div>
          <ChevronRight size={14} className="text-[var(--text-faint)]" />
          <span className="text-[var(--text-primary)] font-extrabold flex items-center gap-1.5">
            <Hash size={14} className="text-[var(--text-faint)]" /> {title}
          </span>
        </div>

        {/* Mobile Title (Hidden on Desktop) */}
        <div className="flex md:hidden flex-col">
          <h1 className="text-sm font-bold text-[var(--text-primary)] leading-tight">{title}</h1>
        </div>
      </div>

      {/* MIDDLE SECTION: Global Search (Command-K Style) */}
      <div className="hidden lg:flex flex-1 max-w-md mx-6">
        <div className="relative w-full group">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[var(--primary)] transition-colors" />
          <input
            type="text"
            placeholder="Search plots, farmers, alerts..."
            className="w-full bg-[var(--bg-card2)] border border-[var(--border)] pl-9 pr-12 py-1.5 rounded-lg text-sm text-[var(--text-primary)] placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent transition-all shadow-inner"
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-sans font-bold text-gray-400 bg-[var(--bg-subtle)] border border-[var(--border)] rounded shadow-sm"><Command size={10} className="inline mr-0.5" />K</kbd>
          </div>
        </div>
      </div>

      {/* RIGHT SECTION: Global Metrics & Actions */}
      <div className="flex items-center gap-3 md:gap-5">
        
        {/* Environment Indicators (Hidden on small screens) */}
        <div className="hidden xl:flex items-center gap-4 text-xs font-semibold border-r border-[var(--border)] pr-4">
          <div className="flex flex-col items-end cursor-help" title="Current Season Active">
            <span className="text-[9px] uppercase tracking-wider text-[var(--text-faint)] font-bold">Season</span>
            <span className="text-[var(--text-secondary)]">Kharif '24</span>
          </div>
          <div className="flex items-center gap-1.5 cursor-help" title="Regional Weather Sync">
            <CloudRain size={16} className="text-blue-500" />
            <span className="text-[var(--text-secondary)]">24°C</span>
          </div>
          <div className="flex items-center gap-1.5 cursor-help" title="Satellite Data Pipeline">
            <Satellite size={16} className="text-[var(--primary)]" />
            <span className="text-[var(--text-secondary)]">Live</span>
          </div>
        </div>

        {/* System Health */}
        <div className="hidden md:flex items-center gap-2 bg-[var(--success-soft)] px-2.5 py-1 rounded-md border border-[var(--success)]/20 shadow-sm cursor-help" title="API Status: Operational">
          <Activity size={12} className="text-[var(--success)] animate-pulse" />
          <span className="text-[10px] font-extrabold text-[var(--success)] uppercase tracking-wider">System Operational</span>
        </div>

        <div className="flex items-center gap-2">
          {/* Notification Bell */}
          <button className="p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] rounded-lg transition-colors relative border border-transparent hover:border-[var(--border)] shadow-sm">
            <Bell size={18} />
            {unreadAlertsCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-[var(--danger)] rounded-full border-2 border-[var(--bg-surface)] shadow-[0_0_8px_var(--danger)]" />
            )}
          </button>

          {/* Enroll Button */}
          {user?.role === 'SUPER_ADMIN' && (
            <button
              onClick={() => setShowAddModal(true)}
              className="bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white px-3 py-1.5 rounded-lg hidden sm:flex items-center gap-1.5 text-xs font-bold shadow-[0_4px_12px_rgba(16,185,129,0.3)] transition-all hover:-translate-y-0.5"
            >
              <Plus size={14} />
              <span>Enroll Plot</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

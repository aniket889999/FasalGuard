import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  PieChart, Map, Shield, Droplets, Layers, Activity, Calendar,
  Building, Users, ChevronRight, ChevronDown, Menu, X, Leaf, User,
  Command, Box, Briefcase
} from './Icon';

export default function Sidebar({ activeTab, setActiveTab, user, isMobileOpen, setIsMobileOpen }) {
  const [collapsed, setCollapsed] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState({
    Overview: true,
    Operations: true,
    Analysis: true,
    Administration: true
  });

  const toggleGroup = (groupTitle) => {
    setExpandedGroups(prev => ({
      ...prev,
      [groupTitle]: !prev[groupTitle]
    }));
  };

  const navGroups = [
    {
      title: 'Overview',
      items: [
        { id: 'executive_overview', label: 'Command Center', icon: Box },
        { id: 'district_intelligence', label: 'District Intelligence', icon: Map },
      ]
    },
    {
      title: 'Operations',
      items: [
        { id: 'insurance', label: 'Loss Assessment', icon: Shield, badge: 2 },
        { id: 'irrigation', label: 'Irrigation Advisory', icon: Droplets },
        { 
          id: 'batch', 
          label: 'Batch Engine', 
          icon: Layers,
          roles: ['SUPER_ADMIN', 'INSURANCE_ANALYST', 'DISTRICT_OFFICER']
        }
      ]
    },
    {
      title: 'Analysis',
      items: [
        { id: 'analytics', label: 'Risk Analytics', icon: Activity },
        { id: 'season_timeline', label: 'Season Timeline', icon: Calendar }
      ]
    },
    {
      title: 'Administration',
      items: [
        { id: 'enterprise', label: 'Enterprise Settings', icon: Building, roles: ['SUPER_ADMIN'] },
        { id: 'users', label: 'User Directory', icon: Users, roles: ['SUPER_ADMIN'] }
      ]
    }
  ];

  const content = (
    <div className={`h-full bg-[var(--bg-surface)] border-r border-[var(--border)] flex flex-col transition-all duration-300 shadow-[2px_0_10px_rgba(0,0,0,0.02)] ${collapsed ? 'w-[72px]' : 'w-64'}`}>
      
      {/* Brand & Workspace Selector */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-[var(--border)] shrink-0 bg-[var(--bg-card)]">
        <div className="flex items-center gap-3 overflow-hidden cursor-pointer group">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[var(--primary)] to-[var(--accent)] flex items-center justify-center shrink-0 shadow-[0_2px_8px_rgba(16,185,129,0.3)] group-hover:scale-105 transition-transform">
            <Leaf size={16} className="text-white" />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="font-extrabold text-[var(--text-primary)] text-sm tracking-tight leading-none group-hover:text-[var(--primary)] transition-colors">FasalGuard</span>
              <span className="text-[10px] font-bold text-[var(--text-faint)] uppercase tracking-widest mt-0.5">Enterprise</span>
            </div>
          )}
        </div>
        <button 
          onClick={() => setCollapsed(!collapsed)}
          className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors hidden md:block shrink-0 bg-[var(--bg-subtle)] hover:bg-[var(--bg-card2)] p-1.5 rounded-md border border-[var(--border)] shadow-sm"
        >
          <Menu size={14} />
        </button>
        <button 
          onClick={() => setIsMobileOpen(false)}
          className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors md:hidden shrink-0"
        >
          <X size={18} />
        </button>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto py-5 space-y-6 custom-scrollbar px-3">
        {navGroups.map((group, idx) => {
          const visibleItems = group.items.filter(item => !item.roles || item.roles.includes(user?.role));
          if (visibleItems.length === 0) return null;

          const isGroupExpanded = expandedGroups[group.title];

          return (
            <div key={idx} className="space-y-1">
              {!collapsed ? (
                <div 
                  onClick={() => toggleGroup(group.title)}
                  className="flex items-center justify-between px-3 py-1 mb-1 text-[10px] font-extrabold text-[var(--text-muted)] uppercase tracking-wider cursor-pointer hover:text-[var(--text-primary)] transition-colors"
                >
                  {group.title}
                  {isGroupExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                </div>
              ) : (
                <div className="h-4" />
              )}
              
              <AnimatePresence>
                {(isGroupExpanded || collapsed) && (
                  <motion.div 
                    initial={collapsed ? false : { height: 0, opacity: 0 }}
                    animate={collapsed ? false : { height: 'auto', opacity: 1 }}
                    exit={collapsed ? false : { height: 0, opacity: 0 }}
                    className="space-y-1 overflow-hidden"
                  >
                    {visibleItems.map(item => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          onClick={() => {
                            setActiveTab(item.id);
                            if (window.innerWidth < 768) setIsMobileOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-all group relative border ${
                            isActive 
                              ? 'bg-[var(--bg-card2)] border-[var(--border)] shadow-[0_2px_4px_rgba(0,0,0,0.02)]' 
                              : 'border-transparent hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                          }`}
                          title={collapsed ? item.label : undefined}
                        >
                          <div className="flex items-center gap-3">
                            {isActive && (
                              <motion.div 
                                layoutId="sidebarActiveIndicator" 
                                className="absolute -left-3 top-2 bottom-2 w-1 bg-[var(--primary)] rounded-r-full shadow-[0_0_8px_var(--primary)]" 
                              />
                            )}
                            <Icon size={16} className={`shrink-0 ${isActive ? 'text-[var(--primary)] drop-shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors'}`} />
                            {!collapsed && (
                              <span className={`text-sm font-semibold truncate ${isActive ? 'text-[var(--text-primary)]' : 'group-hover:text-[var(--text-primary)] transition-colors'}`}>
                                {item.label}
                              </span>
                            )}
                          </div>
                          {!collapsed && item.badge && (
                            <span className="bg-[var(--danger)] text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded-full shadow-[0_0_8px_var(--danger)]">
                              {item.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* User Profile */}
      <div className="p-4 border-t border-[var(--border)] shrink-0 bg-[var(--bg-card)]">
        <button className={`w-full flex items-center gap-3 p-2 rounded-xl hover:bg-[var(--bg-subtle)] transition-colors border border-transparent hover:border-[var(--border)] ${collapsed ? 'justify-center' : ''}`}>
          <div className="relative shrink-0">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-inner">
              <User size={16} className="text-white" />
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-[var(--success)] rounded-full border-2 border-[var(--bg-card)]" />
          </div>
          {!collapsed && (
            <div className="flex-1 overflow-hidden text-left">
              <div className="text-sm font-bold text-[var(--text-primary)] truncate">{user?.full_name}</div>
              <div className="text-xs font-medium text-[var(--text-muted)] truncate">{user?.role.replace('_', ' ')}</div>
            </div>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <div className="hidden md:block h-full shrink-0 z-30 relative">
        {content}
      </div>

      <AnimatePresence>
        {isMobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 md:hidden bg-black/60 backdrop-blur-sm"
            onClick={() => setIsMobileOpen(false)}
          >
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="absolute top-0 bottom-0 left-0 bg-white"
              onClick={e => e.stopPropagation()}
            >
              {content}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

import React, { useState, useEffect } from 'react';
import { Shield, Users, Activity, List, Building, FileText, Settings, Key, Webhook, Database, Mail, CheckCircle, ChevronRight, Play, AlertCircle } from './Icon';
import UserManagement from './UserManagement';
import NotificationCenter from './NotificationCenter';
import { fetchActivities } from '../api';

const EnterpriseAdminPage = ({ toast }) => {
  const [activeTab, setActiveTab] = useState('users');
  const [activities, setActivities] = useState([]);

  useEffect(() => {
    if (activeTab === 'audit' || activeTab === 'activity') {
      fetchActivities()
      .then(data => setActivities(data || []))
      .catch(err => console.error("Error fetching activities", err));
    }
  }, [activeTab]);

  // Organizations are not supported in the current backend.
  // We remove the mock data as requested.

  return (
    <div className="flex flex-col h-full w-full max-w-[1600px] mx-auto p-4 md:p-8 space-y-6">
      
      {/* Header section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-[var(--bg-card)] p-6 md:p-8 rounded-2xl border border-[var(--border)] shadow-sm relative overflow-hidden gap-4 shrink-0">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[var(--primary)] via-[var(--accent)] to-[var(--primary-glow)]" />
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-[var(--text-primary)] tracking-tight flex items-center gap-3">
            <Shield className="text-[var(--primary)]" size={32} />
            Enterprise Admin Center
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-2 max-w-xl leading-relaxed">
            Global system administration, role-based access control, and comprehensive audit tracking for compliance.
          </p>
        </div>
        <div className="bg-[var(--bg-subtle)] border border-[var(--border)] rounded-xl p-3 flex items-center gap-4 shadow-inner">
          <div className="text-center">
            <div className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider">Status</div>
            <div className="text-sm font-bold text-[var(--success)] flex items-center gap-1">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--success)] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--success)]"></span>
              </span>
              Operational
            </div>
          </div>
          <div className="w-px h-8 bg-[var(--border-soft)]"></div>
          <div className="text-center">
            <div className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider">Version</div>
            <div className="text-sm font-mono font-bold text-[var(--text-primary)]">v2.4.1</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-[var(--bg-subtle)] rounded-xl border border-[var(--border)] w-fit shrink-0 shadow-inner">
        <button 
          onClick={() => setActiveTab('users')} 
          className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${
            activeTab === 'users' 
              ? 'bg-[var(--bg-card)] text-[var(--primary)] shadow-sm border border-[var(--border)]' 
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-card)]/50 hover:text-[var(--text-primary)] border border-transparent'
          }`}
        >
          <Users size={16} /> Operator Roles
        </button>
        <button 
          onClick={() => alert("Organization Management is not supported in the current backend.")} 
          className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center gap-2 opacity-50 cursor-not-allowed`}
          title="Organization Management (Unsupported)"
        >
          <Building size={16} /> Organizations
        </button>
        <button 
          onClick={() => setActiveTab('audit')} 
          className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${
            activeTab === 'audit' 
              ? 'bg-[var(--bg-card)] text-[var(--primary)] shadow-sm border border-[var(--border)]' 
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-card)]/50 hover:text-[var(--text-primary)] border border-transparent'
          }`}
        >
          <Activity size={16} /> Audit & Activity Logs
        </button>
        <button 
          onClick={() => setActiveTab('settings')} 
          className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${
            activeTab === 'settings' 
              ? 'bg-[var(--bg-card)] text-[var(--primary)] shadow-sm border border-[var(--border)]' 
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-card)]/50 hover:text-[var(--text-primary)] border border-transparent'
          }`}
        >
          <Settings size={16} /> System Settings
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-1 flex flex-col min-h-0 bg-[var(--bg-card)] rounded-2xl border border-[var(--border)] shadow-sm overflow-hidden">
        
        {activeTab === 'users' && (
          <UserManagement toast={toast} />
        )}
        
        {activeTab === 'organizations' && (
          <div className="flex flex-col items-center justify-center h-full p-12 text-center">
            <Building size={48} className="text-[var(--text-muted)] mb-4 opacity-50" />
            <h3 className="text-lg font-bold text-[var(--text-primary)]">Organization Management</h3>
            <p className="text-sm text-[var(--text-secondary)] mt-2 max-w-md">
              Organization tenancy and API quota management is not supported by the current backend environment.
            </p>
          </div>
        )}
        
        {activeTab === 'audit' && (
          <div className="h-full overflow-y-auto">
            <NotificationCenter activities={activities} />
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="flex flex-col h-full bg-[var(--bg-surface)]">
             <div className="p-6 border-b border-[var(--border)] bg-[var(--bg-card)] flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold text-[var(--text-primary)]">System Configuration</h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1">Configure global platform integrations, API keys, and retention policies.</p>
              </div>
              <button onClick={() => alert("Settings configuration is not supported by the current backend.")} className="btn btn-primary h-9 px-4 text-sm shadow-sm flex items-center gap-2 opacity-50 cursor-not-allowed" title="Save Configuration (Unsupported)">
                <CheckCircle size={14} /> Save Configuration
              </button>
            </div>
            
            <div className="flex-1 overflow-auto p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* API Settings */}
                <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl shadow-sm overflow-hidden">
                  <div className="p-4 border-b border-[var(--border)] bg-[var(--bg-subtle)] flex items-center gap-2">
                    <Key size={16} className="text-[var(--primary)]" />
                    <h4 className="text-sm font-bold text-[var(--text-primary)]">Copernicus API Authentication</h4>
                  </div>
                  <div className="p-4 space-y-4">
                    <div>
                      <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">API Endpoint</label>
                      <input type="text" className="input font-mono text-xs w-full" defaultValue="https://scihub.copernicus.eu/dhus/odata/v1" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">Service Account Token</label>
                      <input type="password" className="input font-mono text-xs w-full" defaultValue="sk_live_v2_f9823hfoih23foi23f" />
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <button className="text-xs font-bold text-[var(--primary)] hover:underline">Rotate Keys</button>
                      <span className="text-[10px] text-[var(--text-muted)] border-l border-[var(--border)] pl-2">Last rotated 45 days ago</span>
                    </div>
                  </div>
                </div>

                {/* Webhooks */}
                <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl shadow-sm overflow-hidden">
                  <div className="p-4 border-b border-[var(--border)] bg-[var(--bg-subtle)] flex items-center gap-2">
                    <Webhook size={16} className="text-[var(--accent)]" />
                    <h4 className="text-sm font-bold text-[var(--text-primary)]">Alert Webhooks</h4>
                  </div>
                  <div className="p-4 space-y-4">
                    <div>
                      <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">Slack / Teams Endpoint</label>
                      <input type="text" className="input font-mono text-xs w-full" defaultValue="https://api.example.com/webhook" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">Event Triggers</label>
                      <div className="space-y-2 mt-2">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" defaultChecked className="w-4 h-4 rounded border-[var(--border)] text-[var(--primary)] focus:ring-[var(--primary)] bg-[var(--bg-card)]" />
                          <span className="text-xs font-semibold text-[var(--text-secondary)]">Critical Crop Loss Detection</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" defaultChecked className="w-4 h-4 rounded border-[var(--border)] text-[var(--primary)] focus:ring-[var(--primary)] bg-[var(--bg-card)]" />
                          <span className="text-xs font-semibold text-[var(--text-secondary)]">Batch Assessment Completion</span>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Database & Retention */}
                <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl shadow-sm overflow-hidden">
                  <div className="p-4 border-b border-[var(--border)] bg-[var(--bg-subtle)] flex items-center gap-2">
                    <Database size={16} className="text-[var(--text-muted)]" />
                    <h4 className="text-sm font-bold text-[var(--text-primary)]">Data Retention</h4>
                  </div>
                  <div className="p-4 space-y-4">
                    <div>
                      <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">Satellite Imagery (GeoTIFF) Retention</label>
                      <select className="input text-xs w-full font-semibold">
                        <option>30 Days (Cost Optimized)</option>
                        <option>90 Days (Standard)</option>
                        <option selected>1 Year (Compliance)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">Audit Log Retention</label>
                      <select className="input text-xs w-full font-semibold">
                        <option>1 Year</option>
                        <option selected>3 Years</option>
                        <option>7 Years</option>
                      </select>
                    </div>
                  </div>
                </div>
                
                {/* SMTP Config */}
                <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl shadow-sm overflow-hidden">
                  <div className="p-4 border-b border-[var(--border)] bg-[var(--bg-subtle)] flex items-center gap-2">
                    <Mail size={16} className="text-[var(--text-muted)]" />
                    <h4 className="text-sm font-bold text-[var(--text-primary)]">SMTP Configuration</h4>
                  </div>
                  <div className="p-4 space-y-4">
                    <div className="flex items-start gap-3 bg-[var(--warn-soft)] text-[var(--warn)] p-3 rounded-lg border border-[var(--warn)]/20 mb-2">
                      <AlertCircle size={16} className="shrink-0 mt-0.5" />
                      <span className="text-xs font-medium">Using default FasalGuard relay. Configure your own SMTP server for white-labeled notifications.</span>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">Host</label>
                        <input type="text" className="input font-mono text-xs w-full" disabled value="smtp.fasalguard.com" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">Port</label>
                        <input type="text" className="input font-mono text-xs w-full" disabled value="587" />
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EnterpriseAdminPage;

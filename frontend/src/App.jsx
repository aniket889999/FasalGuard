import React, { useState, useEffect, Suspense, lazy } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  PieChart, Map, Shield, Droplets, Layers, Activity, 
  Building, Users, FileText, Menu, Search, Bell, CheckCircle, ChevronDown, User, LogOut, Sun
} from './components/Icon';
import ToastContainer, { useToast } from './components/Toast';
import Login from './components/Login';
import { fetchPlots, fetchAssessments, fetchActivities, fetchCurrentUserMe, runAssessment } from './api';
import ErrorBoundary from './components/ErrorBoundary';

const PAGE_IDS = {
  EXECUTIVE_OVERVIEW: "executive-overview",
  DISTRICT_INTELLIGENCE: "district-intelligence",
  CROP_ASSESSMENT: "crop-assessment",
  IRRIGATION_ADVISORY: "irrigation-advisory",
  BATCH_ASSESSMENT: "batch-assessment",
  ANALYTICS: "analytics",
  MAP_INTELLIGENCE: "map-intelligence",
  ENTERPRISE_ADMIN: "enterprise-admin",
  USER_MANAGEMENT: "user-management",
  AUDIT_LOGS: "audit-logs"
};

const ExecutiveOverview = lazy(() => import('./components/ExecutiveOverview'));
const DistrictRiskDashboard = lazy(() => import('./components/DistrictRiskDashboard'));
const PlotMap = lazy(() => import('./components/PlotMap'));
const UserManagement = lazy(() => import('./components/UserManagement'));
const EnterpriseAdminPage = lazy(() => import('./components/EnterpriseAdminPage'));
const BatchAssessmentPage = lazy(() => import('./components/BatchAssessmentPage'));
const NotificationCenter = lazy(() => import('./components/NotificationCenter'));
const InsightsPanel = lazy(() => import('./components/InsightsPanel'));
const AssessmentPanel = lazy(() => import('./components/AssessmentPanel'));
const IrrigationPanel = lazy(() => import('./components/IrrigationPanel'));

const Placeholder = ({ title }) => (
  <div className="flex flex-col items-center justify-center h-64 border-2 border-dashed border-[var(--border)] rounded-xl m-6 bg-[var(--bg-subtle)] text-text-muted">
    <span className="font-bold">Under Construction</span>
    <span className="text-xs">{title} is not yet available in this beta environment.</span>
  </div>
);

export default function App() {
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [activeTab, setActiveTab] = useState(PAGE_IDS.EXECUTIVE_OVERVIEW);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { toasts, toast, removeToast } = useToast();

  const [plots, setPlots] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [activities, setActivities] = useState([]);
  const [selectedPlot, setSelectedPlot] = useState(null);
  const [assessmentResult, setAssessmentResult] = useState(null);
  const [loadingAssessment, setLoadingAssessment] = useState(false);

  useEffect(() => {
    const validateSession = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const userData = await fetchCurrentUserMe();
          setUser(userData);
          loadData();
        } catch (err) {
          if (err.response?.status !== 403) {
            localStorage.removeItem('token');
            setUser(null);
          } else {
            // Still set user to something so they aren't logged out
            // but ideally we'd show an access denied page
            setUser({ role: 'UNKNOWN', full_name: 'Unknown User' });
          }
        }
      }
      setAuthChecking(false);
    };
    validateSession();

    const handleAuthExpired = () => {
      setUser(null);
    };
    window.addEventListener('auth-expired', handleAuthExpired);
    return () => window.removeEventListener('auth-expired', handleAuthExpired);
  }, []);

  const handleRunAssessment = async (plotId) => {
    setLoadingAssessment(true);
    try {
      const res = await runAssessment(plotId, { 
        season_start: "2024-06-01",
        damage_date: new Date().toISOString().split('T')[0],
        season_end: "2024-11-30"
      });
      setAssessmentResult(res);
      toast.success("Assessment completed successfully");
      const updatedA = await fetchAssessments();
      setAssessments(updatedA);
    } catch (err) {
      toast.error("Assessment failed: " + (err.response?.data?.detail || err.message));
    } finally {
      setLoadingAssessment(false);
    }
  };

  const loadData = async () => {
    const normalizeList = (payload) => {
      if (Array.isArray(payload)) return payload;
      if (Array.isArray(payload?.items)) return payload.items;
      if (Array.isArray(payload?.data)) return payload.data;
      if (Array.isArray(payload?.results)) return payload.results;
      if (Array.isArray(payload?.plots)) return payload.plots;
      return [];
    };

    try {
      const [p, a, act] = await Promise.all([fetchPlots(), fetchAssessments(), fetchActivities()]);
      setPlots(normalizeList(p));
      setAssessments(normalizeList(a));
      setActivities(normalizeList(act));
    } catch {
      toast.error("Failed to load dashboard data");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  if (authChecking) {
    return <div className="h-screen flex items-center justify-center bg-[var(--bg-page)] text-sm text-text-muted">Loading FasalGuard...</div>;
  }

  if (!user) {
    return (
      <>
        <Login onAuthSuccess={(u) => { setUser(u); loadData(); }} toast={toast} />
        <ToastContainer toasts={toasts} removeToast={removeToast} />
      </>
    );
  }

  const navGroups = [
    {
      title: 'Dashboard',
      items: [
        { id: PAGE_IDS.EXECUTIVE_OVERVIEW, label: 'Executive Overview', icon: PieChart },
        { id: PAGE_IDS.DISTRICT_INTELLIGENCE, label: 'District Intelligence', icon: Map }
      ]
    },
    {
      title: 'Operations',
      items: [
        { id: PAGE_IDS.CROP_ASSESSMENT, label: 'Crop Loss Assessment', icon: Shield },
        { id: PAGE_IDS.IRRIGATION_ADVISORY, label: 'Irrigation Advisory', icon: Droplets },
        { id: PAGE_IDS.BATCH_ASSESSMENT, label: 'Batch Assessment', icon: Layers }
      ]
    },
    {
      title: 'Analysis',
      items: [
        { id: PAGE_IDS.ANALYTICS, label: 'Analytics', icon: Activity },
        { id: PAGE_IDS.MAP_INTELLIGENCE, label: 'Map Intelligence', icon: Map }
      ]
    },
    {
      title: 'Administration',
      items: [
        { id: PAGE_IDS.ENTERPRISE_ADMIN, label: 'Enterprise Admin', icon: Building, roles: ['SUPER_ADMIN'] },
        { id: PAGE_IDS.USER_MANAGEMENT, label: 'User Management', icon: Users, roles: ['SUPER_ADMIN'] },
        { id: PAGE_IDS.AUDIT_LOGS, label: 'Audit Logs', icon: FileText, roles: ['SUPER_ADMIN'] }
      ]
    }
  ];

  return (
    <div className="h-screen flex bg-[var(--bg-page)] overflow-hidden text-sm">
      {/* Sidebar */}
      <div className={`bg-[var(--bg-card)] border-r border-[var(--border)] flex flex-col transition-all duration-300 ${sidebarCollapsed ? 'w-16' : 'w-60'} shrink-0 z-20 shadow-sm`}>
        <div className="h-14 flex items-center px-4 border-b border-[var(--border)] gap-3 shrink-0">
          <div className="w-8 h-8 rounded bg-primary text-white flex items-center justify-center font-bold text-xs shrink-0">FG</div>
          {!sidebarCollapsed && <span className="font-bold text-text-dark tracking-tight">FasalGuard</span>}
        </div>
        
        <div className="flex-1 overflow-y-auto py-4 custom-scrollbar">
          {navGroups.map((group, idx) => {
            const visibleItems = group.items.filter(item => !item.roles || item.roles.includes(user.role));
            if (visibleItems.length === 0) return null;
            return (
              <div key={idx} className="mb-6 px-3">
                {!sidebarCollapsed && <div className="text-label mb-2 px-3">{group.title}</div>}
                <div className="space-y-0.5">
                  {visibleItems.map(item => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => setActiveTab(item.id)}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors relative ${isActive ? 'bg-[var(--primary-soft)] text-primary font-semibold' : 'text-text-secondary hover:bg-[var(--bg-page)]'}`}
                        title={sidebarCollapsed ? item.label : undefined}
                      >
                        {isActive && <div className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-primary rounded-r" />}
                        <Icon size={16} className={isActive ? 'text-primary' : 'text-text-muted'} />
                        {!sidebarCollapsed && <span>{item.label}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-14 bg-[var(--bg-card)] border-b border-[var(--border)] px-4 flex items-center justify-between shrink-0 shadow-sm z-10">
          <div className="flex items-center gap-4">
            <button onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="text-text-muted hover:text-text-dark">
              <Menu size={18} />
            </button>
            <div className="relative hidden md:block w-64">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input type="text" placeholder="Search..." className="input pl-9 h-8 text-xs bg-[var(--bg-page)] border-transparent focus:border-[var(--border)] focus:bg-white" />
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-3 text-xs font-semibold text-text-secondary">
              <span className="flex items-center gap-1.5"><Sun size={14} className="text-warn"/> Kharif '24</span>
              <span className="flex items-center gap-1.5"><CheckCircle size={14} className="text-success"/> API Active</span>
            </div>
            
            <button className="relative text-text-muted hover:text-text-dark" onClick={() => setActiveTab(PAGE_IDS.AUDIT_LOGS)}>
              <Bell size={18} />
              {activities.length > 0 && <span className="absolute -top-1 -right-1 w-2 h-2 bg-danger rounded-full border border-white"></span>}
            </button>
            
            <div className="flex items-center gap-2 border-l border-[var(--border)] pl-4 cursor-pointer group relative">
              <div className="w-8 h-8 rounded-full bg-[var(--primary-soft)] text-primary flex items-center justify-center font-bold text-xs">
                <User size={14} />
              </div>
              <div className="hidden md:block text-xs">
                <div className="font-bold text-text-dark leading-tight">{user.full_name}</div>
                <div className="text-text-muted leading-tight">{user.role.replace('_', ' ')}</div>
              </div>
              <ChevronDown size={14} className="text-text-muted hidden md:block" />
              
              {/* Fake dropdown on hover */}
              <div className="absolute top-full right-0 mt-2 w-48 bg-white border border-[var(--border)] rounded-md shadow-md opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
                <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-xs text-danger hover:bg-danger hover:text-white flex items-center gap-2">
                  <LogOut size={14} /> Logout
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 bg-[var(--bg-page)] relative">
          <ErrorBoundary onReturn={() => setActiveTab(PAGE_IDS.EXECUTIVE_OVERVIEW)}>
            <Suspense fallback={<div className="p-6 text-sm text-text-muted">Loading module...</div>}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.15 }}
                  className="h-full"
                >
                  {activeTab === PAGE_IDS.EXECUTIVE_OVERVIEW && <ExecutiveOverview plots={plots} assessments={assessments} />}
                  {activeTab === PAGE_IDS.DISTRICT_INTELLIGENCE && <DistrictRiskDashboard plots={plots} assessments={assessments} />}
                  {activeTab === PAGE_IDS.MAP_INTELLIGENCE && (
                    <div className="h-full rounded-xl overflow-hidden shadow-sm">
                      <PlotMap plots={plots} assessments={assessments} selectedPlot={selectedPlot} onSelectPlot={setSelectedPlot} mode="standalone" />
                    </div>
                  )}
                  {activeTab === PAGE_IDS.ANALYTICS && (
                    <div className="h-full rounded-xl overflow-hidden shadow-sm bg-[var(--bg-card)] p-4">
                      <InsightsPanel plots={plots} assessments={assessments} />
                    </div>
                  )}
                  {activeTab === PAGE_IDS.USER_MANAGEMENT && <UserManagement toast={toast} />}
                  {activeTab === PAGE_IDS.ENTERPRISE_ADMIN && <EnterpriseAdminPage toast={toast} userRole={user.role} />}
                  {activeTab === PAGE_IDS.BATCH_ASSESSMENT && <BatchAssessmentPage plots={plots} toast={toast} userRole={user.role} />}
                  {activeTab === PAGE_IDS.AUDIT_LOGS && <NotificationCenter activities={activities} />}
                  
                  {activeTab === PAGE_IDS.CROP_ASSESSMENT && (
                    <div className="flex h-full gap-4">
                      <div className="w-1/2 h-full rounded-xl overflow-hidden border border-[var(--border)] shadow-sm">
                        <PlotMap plots={plots} selectedPlot={selectedPlot} onSelectPlot={setSelectedPlot} />
                      </div>
                      <div className="w-1/2 h-full">
                        <AssessmentPanel 
                          plot={selectedPlot} 
                          assessment={assessments.find(a => a.plot_id === selectedPlot?.id) || assessmentResult}
                          onRunAssessment={handleRunAssessment}
                          loading={loadingAssessment}
                          toast={toast}
                          userRole={user.role}
                        />
                      </div>
                    </div>
                  )}

                  {activeTab === PAGE_IDS.IRRIGATION_ADVISORY && (
                    <div className="flex h-full gap-4">
                      <div className="w-1/2 h-full rounded-xl overflow-hidden border border-[var(--border)] shadow-sm">
                        <PlotMap plots={plots} selectedPlot={selectedPlot} onSelectPlot={setSelectedPlot} />
                      </div>
                      <div className="w-1/2 h-full">
                        <IrrigationPanel 
                          plot={selectedPlot} 
                          toast={toast}
                        />
                      </div>
                    </div>
                  )}

                  {!Object.values(PAGE_IDS).includes(activeTab) && <Placeholder title={activeTab} />}
                </motion.div>
              </AnimatePresence>
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
      
      <ToastContainer toasts={toasts} removeToast={removeToast} />
    </div>
  );
}

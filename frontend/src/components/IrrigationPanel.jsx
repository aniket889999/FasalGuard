import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  runIrrigationAdvisory, 
  fetchPlotAdvisories, 
  fetchFarmerContact, 
  registerFarmerContact 
} from '../api'
import { formatDateTime } from '../utils'
import { 
  Droplets, 
  Leaf, 
  CheckCircle, 
  XCircle, 
  Phone, 
  Clock, 
  RefreshCw, 
  Info,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  TrendingUp
} from './Icon'
import MoistureGauge from './MoistureGauge'
import PhenologyBar from './PhenologyBar'
import AlertBadge from './AlertBadge'
import MoistureHistoryChart from './charts/MoistureHistoryChart'
import WaterDeficitChart from './charts/WaterDeficitChart'
import { fadeSlideUp } from '../animation'

export default function IrrigationPanel({ plot, onAdvisoryRun, toast, userRole }) {
  const [advisory, setAdvisory] = useState(null)
  const [contact, setContact] = useState(null)
  const [loading, setLoading] = useState(false)
  const [advisories, setAdvisories] = useState([])
  
  const [activeSubTab, setActiveSubTab] = useState('live')
  const [showContactForm, setShowContactForm] = useState(false)
  const [expandedSection, setExpandedSection] = useState('message') // progressive disclosure
  
  const [contactForm, setContactForm] = useState({
    phone: '',
    language: 'hindi',
    whatsapp: true
  })

  const canManageIrrigation = ['SUPER_ADMIN', 'INSURANCE_ANALYST', 'DISTRICT_OFFICER'].includes(userRole)

  useEffect(() => {
    if (!plot) return
    setAdvisory(null)
    setAdvisories([])
    setShowContactForm(false)
    setActiveSubTab('live')
    
    const loadPlotAdvisoryData = async () => {
      setLoading(true)
      try {
        const list = await fetchPlotAdvisories(plot.id)
        setAdvisories(list)
        if (list && list.length > 0) {
          setAdvisory(list[0])
        }
      } catch (err) {
        console.error('Advisory history fetch failed:', err)
      }

      try {
        const contactData = await fetchFarmerContact(plot.id)
        setContact(contactData)
        setContactForm({
          phone: contactData.phone_number,
          language: contactData.preferred_language,
          whatsapp: contactData.whatsapp_enabled
        })
      } catch (err) {
        setContact(null)
        setContactForm({ phone: '', language: 'hindi', whatsapp: true })
      }
      setLoading(false)
    }

    loadPlotAdvisoryData()
  }, [plot])

  const handleTriggerAdvisory = async () => {
    if (!canManageIrrigation) {
      toast.error('Only District Officers and Super Admins can query telemetry and run advisories.')
      return
    }
    setLoading(true)
    const todayStr = new Date().toISOString().substring(0, 10)
    try {
      const res = await runIrrigationAdvisory(plot.id, {
        observation_date: todayStr,
        crop_type: plot.crop_type
      })
      setAdvisory(res)
      
      const list = await fetchPlotAdvisories(plot.id)
      setAdvisories(list)
      if (onAdvisoryRun) {
        onAdvisoryRun()
      }
    } catch (err) {
      console.error('Advisory query trigger failed:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSaveContact = async (e) => {
    e.preventDefault()
    if (!canManageIrrigation) {
      toast.error('Only District Officers and Super Admins can update farmer contact registry.')
      return
    }
    try {
      const res = await registerFarmerContact(plot.id, {
        phone_number: contactForm.phone,
        preferred_language: contactForm.language,
        whatsapp_enabled: contactForm.whatsapp,
        sms_enabled: true
      })
      setContact(res)
      setShowContactForm(false)
    } catch (err) {
      console.error('Farmer contact registration failed:', err)
    }
  }

  const toggleSection = (section) => {
    setExpandedSection(expandedSection === section ? null : section)
  }

  return (
    <div className="h-full flex flex-col bg-[var(--bg-surface)] border border-[var(--border)] rounded-xl overflow-hidden text-[var(--text-primary)] shadow-sm relative">
      
      {/* SECTION 1 — HEADER & COMMAND ACTIONS */}
      <div className="p-4 bg-[var(--bg-card)] border-b border-[var(--border)] flex items-center justify-between shrink-0 shadow-sm z-10">
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Droplets size={18} className="text-[var(--accent)]" />
            <span>Advisory Command Center</span>
          </h3>
          <p className="text-[11px] text-[var(--text-secondary)] font-medium mt-1">
            Active Plot: <strong className="text-[var(--text-primary)]">{plot?.farmer_name}</strong>
          </p>
        </div>

        <button
          onClick={handleTriggerAdvisory}
          disabled={loading || !canManageIrrigation}
          className="btn btn-primary h-9 px-4 rounded-lg flex items-center gap-1.5 shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {loading ? (
            <>
              <RefreshCw size={14} className="animate-spin" />
              <span className="font-bold text-xs uppercase tracking-wider">Syncing...</span>
            </>
          ) : (
            <>
              <RefreshCw size={14} />
              <span className="font-bold text-xs uppercase tracking-wider">Sync Telemetry</span>
            </>
          )}
        </button>
      </div>

      {/* SECTION 2 — SUB-TAB SELECTOR */}
      <div className="flex border-b border-[var(--border)] bg-[var(--bg-subtle)] text-xs shrink-0 select-none">
        <button
          onClick={() => setActiveSubTab('live')}
          className={`flex-1 py-3 text-center font-bold transition-all border-b-2 flex items-center justify-center gap-2 ${
            activeSubTab === 'live'
              ? 'border-[var(--accent)] text-[var(--accent)] bg-[var(--bg-card)]'
              : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]/50'
          }`}
        >
          <Droplets size={14} />
          <span>Live Metrics</span>
        </button>
        <button
          onClick={() => setActiveSubTab('history')}
          className={`flex-1 py-3 text-center font-bold transition-all border-b-2 flex items-center justify-center gap-2 ${
            activeSubTab === 'history'
              ? 'border-[var(--accent)] text-[var(--accent)] bg-[var(--bg-card)]'
              : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]/50'
          }`}
        >
          <Clock size={14} />
          <span>Historical Trends</span>
          {advisories.length > 0 && (
            <span className="bg-[var(--bg-card)] px-1.5 py-0.5 rounded border border-[var(--border)] text-[10px] font-mono text-[var(--text-secondary)]">
              {advisories.length}
            </span>
          )}
        </button>
      </div>

      {/* SECTION 3 — CONTENT CONTAINER */}
      <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-4 md:p-6 bg-[var(--bg-surface)]">
        
        {loading ? (
          /* SKELETON LOADING STATE */
          <div className="space-y-4 animate-pulse">
            <div className="grid grid-cols-3 gap-4">
              <div className="h-32 bg-[var(--bg-subtle)] rounded-xl border border-[var(--border)]"></div>
              <div className="h-32 bg-[var(--bg-subtle)] rounded-xl border border-[var(--border)]"></div>
              <div className="h-32 bg-[var(--bg-subtle)] rounded-xl border border-[var(--border)]"></div>
            </div>
            <div className="h-24 bg-[var(--bg-subtle)] rounded-xl border border-[var(--border)]"></div>
            <div className="h-48 bg-[var(--bg-subtle)] rounded-xl border border-[var(--border)]"></div>
            <div className="flex items-center justify-center mt-6 text-[var(--accent)] font-semibold gap-2">
              <RefreshCw size={16} className="animate-spin" /> Querying Satellite Sensors...
            </div>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {activeSubTab === 'live' ? (
              <motion.div
                key="live"
                variants={fadeSlideUp}
                initial="hidden"
                animate="visible"
                exit="hidden"
                className="space-y-4 pb-6"
              >
                {!advisory ? (
                  <div className="border-2 border-dashed border-[var(--border)] bg-[var(--bg-subtle)] rounded-xl p-8 text-center select-none flex flex-col items-center justify-center mt-4">
                    <Leaf size={40} className="text-[var(--text-muted)] mb-4" />
                    <p className="text-sm font-bold text-[var(--text-primary)]">No Advisory Registered</p>
                    <p className="text-xs text-[var(--text-secondary)] mt-2 max-w-xs mx-auto leading-relaxed">
                      Click the "Sync Telemetry" button to execute SAR backscatter and water index models for this plot.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Stat Dashboard Cards Row */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 shrink-0">
                      {/* Gauge */}
                      <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-4 flex flex-col items-center justify-center shadow-sm relative overflow-hidden">
                        <div className="absolute top-2 left-2 text-[10px] uppercase font-bold text-[var(--text-muted)]">Moisture</div>
                        <MoistureGauge value={advisory.soil_moisture_pct} size={90} />
                      </div>

                      {/* Deficit Card */}
                      <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-4 flex flex-col justify-center shadow-sm group hover:border-[var(--accent)] transition-colors">
                        <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold flex items-center gap-1.5 mb-1">
                          <Droplets size={12} className="text-[var(--accent)]" />
                          <span>Water Deficit</span>
                        </span>
                        <span className="text-3xl font-extrabold text-[var(--text-primary)] font-mono mt-1 block tracking-tighter">
                          {advisory.water_deficit_mm.toFixed(1)} <span className="text-lg text-[var(--text-muted)]">mm</span>
                        </span>
                        <span className="text-[10px] text-[var(--text-secondary)] font-medium mt-2 bg-[var(--bg-subtle)] self-start px-2 py-0.5 rounded">
                          Forecast: Next 3 days
                        </span>
                      </div>

                      {/* Detected Crop & NDVI */}
                      <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-4 flex flex-col justify-center shadow-sm">
                        <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold flex items-center gap-1.5 mb-1">
                          <Leaf size={12} className="text-[var(--primary)]" />
                          <span>Crop Telemetry</span>
                        </span>
                        <span className="text-lg font-bold text-[var(--text-primary)] capitalize mt-1 block truncate">
                          {advisory.crop_type_detected}
                        </span>
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-xs text-[var(--text-secondary)] font-mono font-medium">NDVI: {advisory.ndvi.toFixed(2)}</span>
                          <AlertBadge level={advisory.alert_level} />
                        </div>
                      </div>
                    </div>

                    {/* Stage Timeline progress */}
                    <div className="bg-[var(--bg-card)] border border-[var(--border)] p-5 rounded-xl shadow-sm">
                      <h4 className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-4 flex items-center gap-1.5">
                        <Leaf size={14} className="text-[var(--primary)]" />
                        <span>Phenological Growth Stage</span>
                      </h4>
                      <PhenologyBar currentStage={advisory.phenological_stage} />
                    </div>

                    {/* Progressive Disclosure: Message & Communication */}
                    <div className="flex flex-col gap-3 mt-4">
                      
                      {/* Advisory Message Accordion */}
                      <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl overflow-hidden shadow-sm">
                        <button 
                          onClick={() => toggleSection('message')}
                          className="w-full flex items-center justify-between p-4 bg-[var(--bg-subtle)] hover:bg-[var(--bg-surface-hover)] transition-colors"
                        >
                          <div className="flex items-center gap-2">
                            <MessageSquare size={16} className="text-[var(--accent)]" />
                            <span className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">Generated Advisory Instructions</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-[10px] font-mono text-[var(--text-muted)] bg-[var(--bg-card)] px-2 py-0.5 rounded border border-[var(--border)]">NDWI: {advisory.ndwi.toFixed(3)}</span>
                            {expandedSection === 'message' ? <ChevronUp size={16} className="text-[var(--text-muted)]" /> : <ChevronDown size={16} className="text-[var(--text-muted)]" />}
                          </div>
                        </button>
                        
                        <AnimatePresence>
                          {expandedSection === 'message' && (
                            <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                              <div className="p-4 bg-[var(--bg-surface)] space-y-4">
                                <div>
                                  <div className="text-[10px] font-bold text-[var(--text-muted)] uppercase mb-1">Operator Summary (EN)</div>
                                  <div className="bg-[var(--bg-subtle)] p-3 rounded-lg border border-[var(--border)] text-xs text-[var(--text-secondary)] leading-relaxed">
                                    {advisory.advisory_text}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-[10px] font-bold text-[var(--text-muted)] uppercase mb-1">Farmer Translation (HI)</div>
                                  <div className="bg-[var(--bg-subtle)] p-3 rounded-lg border border-[var(--border)] text-xs text-[var(--text-secondary)] leading-relaxed font-sans">
                                    {advisory.advisory_hindi}
                                  </div>
                                </div>
                                <div className="text-xs font-semibold pt-2 border-t border-[var(--border)]">
                                  {advisory.sms_sent ? (
                                    <span className="text-[var(--primary)] flex items-center gap-1.5">
                                      <CheckCircle size={14} /> WhatsApp dispatched successfully
                                    </span>
                                  ) : (
                                    <span className="text-[var(--text-muted)] flex items-center gap-1.5">
                                      <XCircle size={14} /> Not dispatched (Farmer contact missing)
                                    </span>
                                  )}
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      {/* Farmer Registry Accordion */}
                      <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl overflow-hidden shadow-sm">
                        <button 
                          onClick={() => toggleSection('contact')}
                          className="w-full flex items-center justify-between p-4 bg-[var(--bg-subtle)] hover:bg-[var(--bg-surface-hover)] transition-colors"
                        >
                          <div className="flex items-center gap-2">
                            <Phone size={16} className="text-[var(--primary)]" />
                            <span className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">Farmer Notification Registry</span>
                          </div>
                          {expandedSection === 'contact' ? <ChevronUp size={16} className="text-[var(--text-muted)]" /> : <ChevronDown size={16} className="text-[var(--text-muted)]" />}
                        </button>
                        
                        <AnimatePresence>
                          {expandedSection === 'contact' && (
                            <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                              <div className="p-4 bg-[var(--bg-surface)]">
                                
                                <div className="flex justify-between items-center mb-4">
                                  <span className="text-xs text-[var(--text-secondary)]">Manage contact details for automated alerts.</span>
                                  <button
                                    onClick={() => setShowContactForm(!showContactForm)}
                                    className="text-xs text-[var(--accent)] font-bold hover:underline"
                                  >
                                    {showContactForm ? 'Cancel Edit' : 'Edit Registry'}
                                  </button>
                                </div>

                                {contact && !showContactForm ? (
                                  <div className="grid grid-cols-2 gap-4 bg-[var(--bg-subtle)] p-4 rounded-lg border border-[var(--border)]">
                                    <div>
                                      <div className="text-[10px] text-[var(--text-muted)] uppercase font-bold mb-1">WhatsApp Number</div>
                                      <div className="text-sm font-mono font-bold text-[var(--text-primary)]">{contact.phone_number}</div>
                                    </div>
                                    <div>
                                      <div className="text-[10px] text-[var(--text-muted)] uppercase font-bold mb-1">Language Preference</div>
                                      <div className="pill pill-neutral inline-block text-[10px] font-bold uppercase">{contact.preferred_language}</div>
                                    </div>
                                  </div>
                                ) : (
                                  showContactForm && (
                                    <form onSubmit={handleSaveContact} className="bg-[var(--bg-subtle)] border border-[var(--border)] p-4 rounded-lg space-y-4">
                                      <div>
                                        <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">WhatsApp Number</label>
                                        <input
                                          type="text"
                                          required
                                          placeholder="+91XXXXXXXXXX"
                                          value={contactForm.phone}
                                          onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                                          disabled={!canManageIrrigation}
                                          className="input disabled:opacity-50 font-mono"
                                        />
                                      </div>
                                      <div className="grid grid-cols-2 gap-4">
                                        <div>
                                          <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">Language</label>
                                          <select
                                            value={contactForm.language}
                                            onChange={(e) => setContactForm({ ...contactForm, language: e.target.value })}
                                            disabled={!canManageIrrigation}
                                            className="input font-semibold disabled:opacity-50"
                                          >
                                            <option value="hindi">Hindi (हिंदी)</option>
                                            <option value="english">English</option>
                                          </select>
                                        </div>
                                        <div className="flex items-center">
                                          <label className="flex items-center gap-2 cursor-pointer mt-5">
                                            <input
                                              type="checkbox"
                                              checked={contactForm.whatsapp}
                                              onChange={(e) => setContactForm({ ...contactForm, whatsapp: e.target.checked })}
                                              disabled={!canManageIrrigation}
                                              className="w-4 h-4 rounded border-[var(--border)] text-[var(--primary)] focus:ring-[var(--primary)] bg-[var(--bg-card)] disabled:opacity-50"
                                            />
                                            <span className="text-sm font-semibold text-[var(--text-secondary)]">Enable WhatsApp</span>
                                          </label>
                                        </div>
                                      </div>
                                      <button
                                        type="submit"
                                        disabled={!canManageIrrigation}
                                        className="btn btn-primary w-full shadow-sm disabled:opacity-50"
                                      >
                                        Save Registry Settings
                                      </button>
                                    </form>
                                  )
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                    </div>
                  </>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="history"
                variants={fadeSlideUp}
                initial="hidden"
                animate="visible"
                exit="hidden"
                className="space-y-6 pb-6"
              >
                {advisories.length === 0 ? (
                  <div className="text-center py-12 text-[var(--text-muted)] italic font-medium">
                    No historical advisory records logged for this plot.
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 gap-4">
                      {/* Charts */}
                      <div className="bg-[var(--bg-card)] border border-[var(--border)] p-5 rounded-xl shadow-sm">
                        <div className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold mb-4 flex items-center gap-1.5">
                          <TrendingUp size={14} className="text-[var(--primary)]" /> Moisture Telemetry Trend (%)
                        </div>
                        <div className="h-[160px] w-full">
                          <MoistureHistoryChart advisories={advisories} />
                        </div>
                      </div>

                      <div className="bg-[var(--bg-card)] border border-[var(--border)] p-5 rounded-xl shadow-sm">
                        <div className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold mb-4 flex items-center gap-1.5">
                          <Droplets size={14} className="text-[var(--accent)]" /> Moisture Deficit Trend (mm)
                        </div>
                        <div className="h-[160px] w-full">
                          <WaterDeficitChart advisories={advisories} />
                        </div>
                      </div>
                    </div>

                    {/* Past Logs */}
                    <div>
                      <h4 className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-3">
                        Historical Advisory Logs
                      </h4>
                      <div className="space-y-2">
                        {advisories.map((item) => {
                          const active = advisory && advisory.id === item.id
                          return (
                            <div
                              key={item.id}
                              onClick={() => {
                                setAdvisory(item)
                                setActiveSubTab('live') 
                              }}
                              className={`card p-4 cursor-pointer transition-all ${
                                active
                                  ? 'bg-[var(--primary-soft)] border-[var(--primary)] shadow-sm'
                                  : 'bg-[var(--bg-card)] border-[var(--border)] hover:border-[var(--border-strong)] hover:shadow-sm'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 mb-2">
                                <span className={`font-mono text-xs font-bold ${active ? 'text-[var(--primary)]' : 'text-[var(--text-secondary)]'}`}>
                                  {formatDateTime(item.created_at)}
                                </span>
                                <AlertBadge level={item.alert_level} />
                              </div>
                              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[var(--text-muted)]">
                                <span>Moisture: <strong className="text-[var(--text-primary)] font-mono">{item.soil_moisture_pct.toFixed(0)}%</strong></span>
                                <span>Deficit: <strong className="text-[var(--text-primary)] font-mono">{item.water_deficit_mm.toFixed(1)} mm</strong></span>
                                <span>NDWI: <strong className="text-[var(--text-primary)] font-mono">{item.ndwi.toFixed(3)}</strong></span>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    </div>
  )
}

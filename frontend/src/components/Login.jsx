import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Leaf, Eye, EyeOff, AlertCircle, ChevronDown, Lock, Mail, Server, CheckCircle } from './Icon';
import { loginUser } from '../api';

export default function Login({ onAuthSuccess, toast }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);

  useEffect(() => {
    const handleKeyUp = (e) => setCapsLock(e.getModifierState('CapsLock'));
    window.addEventListener('keyup', handleKeyUp);
    return () => window.removeEventListener('keyup', handleKeyUp);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Email and password are required.');
      return;
    }
    setLoading(true);
    try {
      const data = await loginUser(email, password);
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('refresh_token', data.refresh_token);
      onAuthSuccess(data.user);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Authentication failed. Verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen w-full flex bg-[var(--bg-page)] font-sans">
      
      {/* Left side: Branding / Illustration (Compact) */}
      <div className="hidden lg:flex w-1/2 flex-col justify-center px-20 bg-gradient-to-br from-primary to-indigo-900 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10">
          <Server size={300} />
        </div>
        <div className="relative z-10 max-w-lg">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-white text-primary p-2 rounded-md">
              <Leaf size={24} />
            </div>
            <h1 className="text-3xl font-bold tracking-tight">FasalGuard Enterprise</h1>
          </div>
          <p className="text-lg text-blue-100 mb-8 font-medium leading-relaxed">
            Parametric crop insurance intelligence. Monitor portfolios, analyze Sentinel-2 telemetry, and automate claim settlements.
          </p>
          <div className="flex items-center gap-4 text-xs font-bold uppercase tracking-wider text-blue-200/80">
            <span className="flex items-center gap-1"><CheckCircle size={14} className="text-emerald-400" /> SOC2 Compliant</span>
            <span className="flex items-center gap-1"><CheckCircle size={14} className="text-emerald-400" /> ISO 27001</span>
          </div>
        </div>
      </div>

      {/* Right side: Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 bg-[var(--bg-page)] relative">
        <div className="w-full max-w-[400px]">
          
          <div className="lg:hidden flex items-center justify-center gap-3 mb-8">
            <div className="bg-primary text-white p-1.5 rounded-md">
              <Leaf size={20} />
            </div>
            <h1 className="text-xl font-bold text-text-dark tracking-tight">FasalGuard</h1>
          </div>

          <div className="card shadow-md">
            <div className="p-6 md:p-8 border-b border-[var(--border)]">
              <h2 className="text-xl font-bold text-text-dark">Operator Login</h2>
              <p className="text-xs text-text-secondary mt-1">Authenticate to access the intelligence platform.</p>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 md:p-8 space-y-4">
              
              <div>
                <label className="text-label block mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input pl-9"
                    placeholder="name@organization.com"
                  />
                </div>
              </div>

              <div>
                <label className="text-label block mb-1.5">Password</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input pl-9 pr-9"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-dark"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                
                <AnimatePresence>
                  {capsLock && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="text-xs text-warn flex items-center gap-1 mt-1 font-semibold">
                      <AlertCircle size={12} /> Caps Lock is on
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="flex items-center justify-between text-xs mt-2">
                <label className="flex items-center gap-2 cursor-pointer text-text-secondary hover:text-text-dark">
                  <input type="checkbox" className="rounded border-[var(--border)] text-primary focus:ring-primary h-3 w-3" />
                  Remember me
                </label>
                <a href="#" className="text-primary hover:text-primary-hover font-semibold">Forgot Password?</a>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary w-full h-10 mt-6 shadow-sm"
              >
                {loading ? 'Authenticating...' : 'Sign In'}
              </button>
            </form>

            <div className="p-4 bg-[var(--bg-subtle)] border-t border-[var(--border)] text-center text-xs">
              <span className="text-text-secondary">Need access? </span>
              <a href="#" className="text-primary font-semibold">Contact your organization administrator.</a>
            </div>
          </div>

          <div className="mt-6 border border-[var(--border)] rounded-md overflow-hidden bg-white shadow-sm">
            <button
              type="button"
              onClick={() => setDemoOpen(!demoOpen)}
              className="w-full flex items-center justify-between p-3 text-xs font-bold text-text-secondary hover:text-text-dark bg-[var(--bg-subtle)]"
            >
              Test Accounts (Demo)
              <ChevronDown size={14} className={`transition-transform ${demoOpen ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence>
              {demoOpen && (
                <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                  <div className="p-3 grid grid-cols-2 gap-2 bg-white text-xs font-mono">
                    <button onClick={() => { setEmail('admin@fasalguard.com'); setPassword('FasalGuard123!'); }} className="p-2 border border-[var(--border)] rounded hover:bg-[var(--bg-subtle)] text-left">
                      <span className="block font-sans font-bold text-primary mb-0.5">Super Admin</span>
                      admin@fasalguard.com
                    </button>
                    <button onClick={() => { setEmail('analyst@fasalguard.com'); setPassword('FasalGuard123!'); }} className="p-2 border border-[var(--border)] rounded hover:bg-[var(--bg-subtle)] text-left">
                      <span className="block font-sans font-bold text-info mb-0.5">Insurance Analyst</span>
                      analyst@fasalguard.com
                    </button>
                    <button onClick={() => { setEmail('officer@fasalguard.com'); setPassword('FasalGuard123!'); }} className="p-2 border border-[var(--border)] rounded hover:bg-[var(--bg-subtle)] text-left">
                      <span className="block font-sans font-bold text-success mb-0.5">District Officer</span>
                      officer@fasalguard.com
                    </button>
                    <button onClick={() => { setEmail('auditor@fasalguard.com'); setPassword('FasalGuard123!'); }} className="p-2 border border-[var(--border)] rounded hover:bg-[var(--bg-subtle)] text-left">
                      <span className="block font-sans font-bold text-warn mb-0.5">Auditor</span>
                      auditor@fasalguard.com
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

        </div>
      </div>
    </div>
  );
}

// Local check circle

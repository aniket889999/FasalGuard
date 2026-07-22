import { format, formatDistanceToNow, parseISO } from 'date-fns'

export function severityColor(loss_pct) {
  if (loss_pct == null) return 'var(--text-faint)'
  if (loss_pct < 0.15)  return 'var(--primary)'
  if (loss_pct < 0.30)  return 'var(--warn)'
  if (loss_pct < 0.60)  return 'var(--orange)'
  return 'var(--danger)'
}
export function severityLabel(loss_pct) {
  if (loss_pct == null) return 'Not Assessed'
  if (loss_pct < 0.15)  return 'Healthy'
  if (loss_pct < 0.30)  return 'Minor Loss'
  if (loss_pct < 0.60)  return 'Moderate Loss'
  return 'Severe Loss'
}
export function severityPillClass(loss_pct) {
  if (loss_pct == null) return 'pill pill-neutral'
  if (loss_pct < 0.15)  return 'pill pill-emerald'
  if (loss_pct < 0.30)  return 'pill pill-amber'
  if (loss_pct < 0.60)  return 'pill pill-orange'
  return 'pill pill-red'
}
export function alertPillClass(level) {
  const map = {none:'pill-neutral',low:'pill-emerald',medium:'pill-amber',high:'pill-orange',critical:'pill-red'}
  return `pill ${map[level] || 'pill-neutral'}`
}
export function alertGlowClass(level) {
  if (level === 'critical') return 'glow-danger pulse-danger'
  if (level === 'high')     return 'pulse-warn'
  if (level === 'low' || level === 'none') return 'glow-primary'
  return ''
}
export function formatINR(amount) {
  return new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(amount||0)
}
export function formatDate(iso) {
  try { return format(parseISO(iso), 'dd MMM yyyy') } catch { return iso || '—' }
}
export function formatDateTime(iso) {
  try { return format(parseISO(iso), 'dd MMM yyyy, HH:mm') } catch { return iso || '—' }
}
export function timeAgo(iso) {
  try { return formatDistanceToNow(parseISO(iso), {addSuffix:true}) } catch { return '—' }
}
export function ndviLabel(val) {
  if (val == null) return '—'
  if (val < 0.2) return 'Bare / Dead'
  if (val < 0.4) return 'Sparse'
  if (val < 0.6) return 'Moderate'
  return 'Healthy'
}
export function ndviColor(val) {
  if (val == null) return 'var(--text-faint)'
  if (val < 0.2) return 'var(--danger)'
  if (val < 0.4) return 'var(--warn)'
  if (val < 0.6) return 'var(--orange)'
  return 'var(--primary)'
}
export function moistureColor(pct) {
  if (pct < 25) return 'var(--danger)'
  if (pct < 45) return 'var(--warn)'
  if (pct < 70) return 'var(--primary)'
  return 'var(--cyan)'
}
export function cropLabel(type) {
  const map = {wheat:'Wheat',rice:'Rice',cotton:'Cotton',sugarcane:'Sugarcane',soybean:'Soybean',maize:'Maize'}
  return map[type?.toLowerCase()] || type || 'Unknown'
}

import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAppliances } from '../hooks/useAppliances'
import { useAuthStore } from '../stores/authStore'
import { useNotificationStore } from '../stores/notificationStore'
import { supabase } from '../lib/supabase'
import { getHealthColor, getHealthLabel } from '../utils/healthScore'
import { Activity, AlertTriangle, CheckCircle, Clock, FileText, MapPin, Plus, Zap } from 'lucide-react'
import type { Notification } from '../types/database.types'

function HealthRing({ score }: { score: number }) {
  const color = getHealthColor(score)
  const r = 36
  const circ = 2 * Math.PI * r
  const offset = circ - (score / 100) * circ
  return (
    <div className="relative w-24 h-24 flex items-center justify-center">
      <svg className="absolute" width="96" height="96" viewBox="0 0 96 96" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="48" cy="48" r={r} fill="none" stroke="#1a2235" strokeWidth="8" />
        <circle cx="48" cy="48" r={r} fill="none" stroke={color} strokeWidth="8"
          strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.5s ease' }} />
      </svg>
      <span className="text-xl font-display font-bold" style={{ color }}>{score}</span>
    </div>
  )
}

export default function Dashboard() {
  const { appliances, loading } = useAppliances()
  const { profile } = useAuthStore()
  const { setNotifications } = useNotificationStore()

  useEffect(() => {
    if (!profile?.id) return
    supabase
      .from('notifications')
      .select('*')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(20)
      .then(({ data }) => {
        if (data) setNotifications(data as Notification[])
      })
  }, [profile?.id])

  const expiringCount = appliances.filter(a => {
    const expiry = new Date(a.warranty_expiry_date)
    const diff = (expiry.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    return diff >= 0 && diff <= 30
  }).length

  const avgHealth = appliances.length
    ? Math.round(appliances.reduce((s, a) => s + a.health_score, 0) / appliances.length)
    : 0

  const iotConnected = appliances.filter(a => a.iot_connected).length

  const stats = [
    { label: 'Total Appliances', value: appliances.length, icon: Activity, color: 'brand-blue' },
    { label: 'Avg Health Score', value: `${avgHealth}%`, icon: CheckCircle, color: 'brand-teal' },
    { label: 'Warranties Expiring', value: expiringCount, icon: AlertTriangle, color: 'brand-amber' },
    { label: 'IoT Connected', value: iotConnected, icon: Zap, color: 'brand-purple' },
  ]

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div>
        <h2 className="font-display font-bold text-2xl text-white">
          Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}, {profile?.name?.split(' ')[0]} 👋
        </h2>
        <p className="text-slate-400 mt-1">Here's an overview of your appliances</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-bg-card border border-border rounded-2xl p-5">
            <div className={`w-10 h-10 rounded-xl bg-${color}/10 flex items-center justify-center mb-3`}>
              <Icon size={20} className={`text-${color}`} />
            </div>
            <p className="text-2xl font-display font-bold text-white">{value}</p>
            <p className="text-slate-400 text-sm mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-3 gap-4">
        <Link to="/bills" className="bg-bg-card border border-border rounded-2xl p-5 hover:border-brand-blue/50 transition-all group">
          <FileText size={24} className="text-brand-blue mb-3 group-hover:scale-110 transition-transform" />
          <p className="font-semibold text-white text-sm">Scan Bill</p>
          <p className="text-xs text-slate-500 mt-1">Add appliance from receipt</p>
        </Link>
        <Link to="/service" className="bg-bg-card border border-border rounded-2xl p-5 hover:border-brand-teal/50 transition-all group">
          <MapPin size={24} className="text-brand-teal mb-3 group-hover:scale-110 transition-transform" />
          <p className="font-semibold text-white text-sm">Find Service</p>
          <p className="text-xs text-slate-500 mt-1">Nearby service centres</p>
        </Link>
        <Link to="/iot" className="bg-bg-card border border-border rounded-2xl p-5 hover:border-brand-purple/50 transition-all group">
          <Activity size={24} className="text-brand-purple mb-3 group-hover:scale-110 transition-transform" />
          <p className="font-semibold text-white text-sm">IoT Monitor</p>
          <p className="text-xs text-slate-500 mt-1">Live device health</p>
        </Link>
      </div>

      {/* Appliances */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display font-semibold text-white text-lg">My Appliances</h3>
          <Link to="/bills" className="flex items-center gap-2 bg-brand-blue/10 hover:bg-brand-blue/20 text-brand-blue text-sm px-3 py-1.5 rounded-lg transition-all">
            <Plus size={14} /> Add Appliance
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1,2,3].map(i => (
              <div key={i} className="bg-bg-card border border-border rounded-2xl p-5 animate-pulse h-36" />
            ))}
          </div>
        ) : appliances.length === 0 ? (
          <div className="bg-bg-card border border-border rounded-2xl p-12 text-center">
            <Activity size={40} className="text-slate-600 mx-auto mb-4" />
            <p className="text-white font-semibold">No appliances yet</p>
            <p className="text-slate-400 text-sm mt-2">Scan a bill or add manually to get started</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {appliances.map(a => {
              const warrantyDays = Math.ceil((new Date(a.warranty_expiry_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
              return (
                <div key={a.id} className="bg-bg-card border border-border rounded-2xl p-5 hover:border-brand-blue/30 transition-all">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h4 className="font-semibold text-white text-sm">{a.name}</h4>
                      <p className="text-slate-400 text-xs mt-1">{a.brand} · {a.model}</p>
                      {a.iot_connected && (
                        <span className="inline-flex items-center gap-1 mt-2 text-xs bg-brand-teal/10 text-brand-teal px-2 py-0.5 rounded-full">
                          <Zap size={10} /> IoT Connected
                        </span>
                      )}
                    </div>
                    <HealthRing score={a.health_score} />
                  </div>
                  <div className="mt-4 pt-4 border-t border-border/50 flex items-center gap-4">
                    <div className="flex items-center gap-1.5 text-xs text-slate-400">
                      <Clock size={12} />
                      {warrantyDays > 0
                        ? <span className={warrantyDays <= 30 ? 'text-brand-amber' : ''}>{warrantyDays}d warranty</span>
                        : <span className="text-red-400">Warranty expired</span>
                      }
                    </div>
                    <div className="text-xs text-slate-500">
                      Health: <span style={{ color: getHealthColor(a.health_score) }}>{getHealthLabel(a.health_score)}</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

import { useState } from 'react'
import { useAppliances } from '../hooks/useAppliances'
import { useIoTRealtime } from '../hooks/useIoTRealtime'
import { supabase } from '../lib/supabase'
import { getHealthColor, getRiskColor, getRiskLabel, calculateInsurancePremium } from '../utils/healthScore'
import {
  Activity, Zap, Thermometer, Gauge, AlertTriangle, RefreshCw,
  Wifi, WifiOff, TrendingUp, Shield
} from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area
} from 'recharts'
import toast from 'react-hot-toast'

function MetricCard({ label, value, unit, icon: Icon, color }: {
  label: string; value: string | number; unit?: string; icon: any; color: string
}) {
  return (
    <div className="bg-bg-tertiary rounded-xl p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-slate-400">{label}</span>
        <Icon size={14} style={{ color }} />
      </div>
      <p className="text-xl font-display font-bold text-white">
        {value}<span className="text-sm text-slate-400 ml-1">{unit}</span>
      </p>
    </div>
  )
}

export default function IoTHealth() {
  const { appliances } = useAppliances()
  const iotAppliances = appliances.filter(a => a.iot_connected)
  const [selectedId, setSelectedId] = useState<string>(iotAppliances[0]?.id ?? '')
  const { latestReading, isLive, readings } = useIoTRealtime(selectedId)
  const [simulating, setSimulating] = useState(false)
  const [riskData, setRiskData] = useState<any>(null)

  const selectedAppliance = appliances.find(a => a.id === selectedId)

  const simulateReading = async () => {
    if (!selectedId) return
    setSimulating(true)
    try {
      const { data, error } = await supabase.functions.invoke('generate-iot-reading', {
        body: { applianceId: selectedId },
      })
      if (error) throw error
      toast.success('New IoT reading generated!')
    } catch {
      // Insert mock reading directly
      const { data: profile } = await supabase.auth.getUser()
      if (profile.user) {
        const health = selectedAppliance?.health_score ?? 80
        await supabase.from('iot_readings').insert({
          appliance_id: selectedId,
          user_id: profile.user.id,
          temperature: 5 + Math.random() * 3,
          vibration: 0.2 + Math.random() * 0.4,
          power_draw: 130 + Math.random() * 30,
          rpm: 2900 + Math.random() * 200,
          error_codes: [],
          health_score: health + Math.floor(Math.random() * 5 - 2),
          risk_score: 100 - health + Math.floor(Math.random() * 10),
        })
        toast.success('Simulated reading added!')
      }
    }
    setSimulating(false)
  }

  const fetchRiskScore = async () => {
    if (!selectedId) return
    try {
      const { data, error } = await supabase.functions.invoke('get-risk-score', {
        body: { applianceId: selectedId },
      })
      if (data) setRiskData(data)
    } catch {}
  }

  const chartData = readings.slice().reverse().map((r, i) => ({
    time: new Date(r.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    health: r.health_score,
    power: r.power_draw ?? 0,
    vibration: (r.vibration ?? 0) * 100,
  }))

  const healthColor = getHealthColor(selectedAppliance?.health_score ?? 0)
  const riskScore = latestReading?.risk_score ?? 0
  const premium = selectedAppliance
    ? calculateInsurancePremium(selectedAppliance.category, riskScore)
    : 0

  return (
    <div className="space-y-6">
      {/* Appliance selector */}
      <div className="flex flex-wrap gap-3">
        {iotAppliances.map(a => (
          <button
            key={a.id}
            onClick={() => setSelectedId(a.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
              selectedId === a.id
                ? 'bg-brand-blue text-white'
                : 'bg-bg-card border border-border text-slate-400 hover:text-white'
            }`}
          >
            <Wifi size={14} />
            {a.name}
          </button>
        ))}
        {iotAppliances.length === 0 && (
          <div className="text-slate-400 text-sm">No IoT-connected appliances found.</div>
        )}
      </div>

      {selectedAppliance && (
        <>
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div>
                <h3 className="font-display font-semibold text-xl text-white">{selectedAppliance.name}</h3>
                <p className="text-slate-400 text-sm">{selectedAppliance.brand} · {selectedAppliance.iot_platform}</p>
              </div>
              {isLive && (
                <div className="flex items-center gap-2 bg-green-500/10 border border-green-500/20 text-green-400 px-3 py-1.5 rounded-full text-xs font-medium">
                  <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                  LIVE
                </div>
              )}
            </div>
            <button
              onClick={simulateReading}
              disabled={simulating}
              className="flex items-center gap-2 bg-brand-teal/10 hover:bg-brand-teal/20 text-brand-teal px-4 py-2 rounded-xl text-sm font-medium transition-all"
            >
              <RefreshCw size={15} className={simulating ? 'animate-spin' : ''} />
              Simulate Reading
            </button>
          </div>

          {/* Health score */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-bg-card border border-border rounded-2xl p-6 flex items-center gap-5">
              <div className="relative w-20 h-20">
                <svg width="80" height="80" viewBox="0 0 80 80" style={{ transform: 'rotate(-90deg)' }}>
                  <circle cx="40" cy="40" r="32" fill="none" stroke="#1a2235" strokeWidth="8" />
                  <circle cx="40" cy="40" r="32" fill="none" stroke={healthColor} strokeWidth="8"
                    strokeDasharray={`${2 * Math.PI * 32}`}
                    strokeDashoffset={`${2 * Math.PI * 32 * (1 - (selectedAppliance.health_score) / 100)}`}
                    strokeLinecap="round" style={{ transition: 'stroke-dashoffset 0.5s' }} />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-lg font-display font-bold" style={{ color: healthColor }}>
                    {selectedAppliance.health_score}
                  </span>
                </div>
              </div>
              <div>
                <p className="text-slate-400 text-sm">Health Score</p>
                <p className="font-display font-bold text-2xl text-white">{selectedAppliance.health_score}/100</p>
              </div>
            </div>

            <div className="bg-bg-card border border-border rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-2">
                <Shield size={16} className="text-brand-amber" />
                <span className="text-slate-400 text-sm">Risk Score</span>
              </div>
              <p className="font-display font-bold text-3xl" style={{ color: getRiskColor(riskScore) }}>
                {riskScore}<span className="text-sm text-slate-400">/100</span>
              </p>
              <p className="text-sm mt-1" style={{ color: getRiskColor(riskScore) }}>{getRiskLabel(riskScore)}</p>
            </div>

            <div className="bg-bg-card border border-border rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp size={16} className="text-brand-purple" />
                <span className="text-slate-400 text-sm">Insurance Premium</span>
              </div>
              <p className="font-display font-bold text-3xl text-white">₹{premium.toLocaleString()}</p>
              <p className="text-xs text-slate-500 mt-1">Estimated annual premium</p>
            </div>
          </div>

          {/* Latest readings */}
          {latestReading && (
            <div className="bg-bg-card border border-border rounded-2xl p-6">
              <h4 className="font-display font-semibold text-white mb-4">Latest Sensor Readings</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {latestReading.temperature !== undefined && (
                  <MetricCard label="Temperature" value={latestReading.temperature.toFixed(1)} unit="°C" icon={Thermometer} color="#4f8ef7" />
                )}
                {latestReading.vibration !== undefined && (
                  <MetricCard label="Vibration" value={latestReading.vibration.toFixed(2)} unit="g" icon={Activity} color="#2dd4bf" />
                )}
                {latestReading.power_draw !== undefined && (
                  <MetricCard label="Power Draw" value={latestReading.power_draw.toFixed(0)} unit="W" icon={Zap} color="#f59e0b" />
                )}
                {latestReading.rpm !== undefined && (
                  <MetricCard label="RPM" value={latestReading.rpm.toFixed(0)} unit="rpm" icon={Gauge} color="#a78bfa" />
                )}
              </div>
              {latestReading.error_codes?.length > 0 && (
                <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-2">
                  <AlertTriangle size={16} className="text-red-400" />
                  <span className="text-sm text-red-300">{latestReading.error_codes.join(', ')}</span>
                </div>
              )}
            </div>
          )}

          {/* Charts */}
          {chartData.length > 1 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-bg-card border border-border rounded-2xl p-6">
                <h4 className="font-display font-semibold text-white mb-4">Health Score Trend</h4>
                <ResponsiveContainer width="100%" height={180}>
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="healthGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f8ef7" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#4f8ef7" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2a3a55" />
                    <XAxis dataKey="time" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                    <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                    <Tooltip contentStyle={{ background: '#1f2d45', border: '1px solid #2a3a55', borderRadius: '8px' }} />
                    <Area type="monotone" dataKey="health" stroke="#4f8ef7" fill="url(#healthGrad)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-bg-card border border-border rounded-2xl p-6">
                <h4 className="font-display font-semibold text-white mb-4">Power Draw (W)</h4>
                <ResponsiveContainer width="100%" height={180}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2a3a55" />
                    <XAxis dataKey="time" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
                    <Tooltip contentStyle={{ background: '#1f2d45', border: '1px solid #2a3a55', borderRadius: '8px' }} />
                    <Line type="monotone" dataKey="power" stroke="#f59e0b" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

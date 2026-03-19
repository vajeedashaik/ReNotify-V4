import { useState } from 'react'
import { useRetailerData } from '../hooks/useRetailerData'
import { useAuthStore } from '../stores/authStore'
import { supabase } from '../lib/supabase'
import {
  Users, TrendingUp, AlertTriangle, CheckCircle, Download,
  Search, Filter
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts'
import type { RetailerCustomer } from '../types/database.types'
import toast from 'react-hot-toast'

const COLORS = ['#22c55e', '#f59e0b', '#ef4444']

export default function RetailerDashboard() {
  const { profile } = useAuthStore()
  const { customers, loading, stats } = useRetailerData(profile?.id ?? '')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [exporting, setExporting] = useState(false)

  const filtered = customers.filter(c => {
    const matchSearch = !search || c.customer_name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search) || c.brand.toLowerCase().includes(search.toLowerCase())
    const matchStatus = !statusFilter || c.warranty_status === statusFilter
    return matchSearch && matchStatus
  })

  const pieData = [
    { name: 'Active', value: stats.active },
    { name: 'Expiring Soon', value: stats.expiringSoon },
    { name: 'Expired', value: stats.expired },
  ]

  // Brand distribution
  const brandCounts: Record<string, number> = {}
  customers.forEach(c => { brandCounts[c.brand] = (brandCounts[c.brand] ?? 0) + 1 })
  const brandData = Object.entries(brandCounts).sort((a, b) => b[1] - a[1]).slice(0, 8)
    .map(([name, count]) => ({ name, count }))

  const handleExport = async () => {
    setExporting(true)
    try {
      const { data, error } = await supabase.functions.invoke('retailer-export')
      if (error) throw error
      const blob = new Blob([data], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `customers-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      toast.success('Export ready!')
    } catch {
      // Manual CSV export
      const headers = 'Name,Phone,Pincode,Appliance,Model,Brand,Purchase Date,Warranty Expiry,Status'
      const rows = customers.map(c =>
        `${c.customer_name},${c.phone},${c.pincode},${c.appliance_name},${c.appliance_model},${c.brand},${c.purchase_date},${c.warranty_expiry},${c.warranty_status}`
      )
      const csv = [headers, ...rows].join('\n')
      const blob = new Blob([csv], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `customers-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      toast.success('CSV exported!')
    }
    setExporting(false)
  }

  const statCards = [
    { label: 'Total Customers', value: stats.total.toLocaleString(), icon: Users, color: 'brand-blue' },
    { label: 'Active Warranties', value: stats.active.toLocaleString(), icon: CheckCircle, color: 'brand-teal' },
    { label: 'Expiring Soon', value: stats.expiringSoon.toLocaleString(), icon: AlertTriangle, color: 'brand-amber' },
    { label: 'Expired', value: stats.expired.toLocaleString(), icon: TrendingUp, color: 'red-400' },
  ]

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-bg-card border border-border rounded-2xl p-5">
            <div className={`w-10 h-10 rounded-xl bg-${color}/10 flex items-center justify-center mb-3`}>
              <Icon size={20} className={`text-${color}`} />
            </div>
            <p className="text-2xl font-display font-bold text-white">{value}</p>
            <p className="text-slate-400 text-sm mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-bg-card border border-border rounded-2xl p-6">
          <h3 className="font-display font-semibold text-white mb-4">Warranty Status Distribution</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={3} dataKey="value">
                {pieData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
              </Pie>
              <Legend formatter={(value) => <span style={{ color: '#94a3b8', fontSize: '12px' }}>{value}</span>} />
              <Tooltip contentStyle={{ background: '#1f2d45', border: '1px solid #2a3a55', borderRadius: '8px' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-bg-card border border-border rounded-2xl p-6">
          <h3 className="font-display font-semibold text-white mb-4">Top Brands</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={brandData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#2a3a55" horizontal={false} />
              <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 10 }} />
              <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} width={70} />
              <Tooltip contentStyle={{ background: '#1f2d45', border: '1px solid #2a3a55', borderRadius: '8px' }} />
              <Bar dataKey="count" fill="#4f8ef7" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Table */}
      <div className="bg-bg-card border border-border rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display font-semibold text-white">Customer Database</h3>
          <button
            onClick={handleExport}
            disabled={exporting}
            className="flex items-center gap-2 bg-brand-teal/10 hover:bg-brand-teal/20 text-brand-teal text-sm px-4 py-2 rounded-lg transition-all"
          >
            <Download size={15} />
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
        </div>

        <div className="flex gap-3 mb-4">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by name, phone or brand..."
              className="w-full bg-bg-tertiary border border-border rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-brand-blue"
            />
          </div>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="bg-bg-tertiary border border-border rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-brand-blue"
          >
            <option value="">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="EXPIRING_SOON">Expiring Soon</option>
            <option value="EXPIRED">Expired</option>
          </select>
        </div>

        {loading ? (
          <div className="text-center py-8 text-slate-400">Loading customer data...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-slate-400">
                  {['Name', 'Phone', 'Appliance', 'Brand', 'Purchase Date', 'Warranty Expiry', 'Status'].map(h => (
                    <th key={h} className="pb-3 text-left font-medium pr-4">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {filtered.slice(0, 100).map(c => (
                  <tr key={c.id} className="hover:bg-bg-tertiary/50 transition-colors">
                    <td className="py-3 pr-4 text-white font-medium">{c.customer_name}</td>
                    <td className="py-3 pr-4 text-slate-400">{c.phone}</td>
                    <td className="py-3 pr-4 text-slate-300">{c.appliance_name}</td>
                    <td className="py-3 pr-4 text-slate-300">{c.brand}</td>
                    <td className="py-3 pr-4 text-slate-400">{c.purchase_date}</td>
                    <td className="py-3 pr-4 text-slate-400">{c.warranty_expiry}</td>
                    <td className="py-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        c.warranty_status === 'ACTIVE' ? 'bg-green-500/10 text-green-400' :
                        c.warranty_status === 'EXPIRING_SOON' ? 'bg-amber-500/10 text-amber-400' :
                        'bg-red-500/10 text-red-400'
                      }`}>
                        {c.warranty_status.replace('_', ' ')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="text-xs text-slate-500 mt-3">Showing {Math.min(100, filtered.length)} of {filtered.length} customers</p>
          </div>
        )}
      </div>
    </div>
  )
}

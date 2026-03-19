import { useState, useEffect } from 'react'
import dynamic from 'react-leaflet' // will import lazily
import { useServiceCentres } from '../hooks/useServiceCentres'
import { useAuthStore } from '../stores/authStore'
import { useAppliances } from '../hooks/useAppliances'
import { supabase } from '../lib/supabase'
import { MapPin, Star, Phone, Shield, Clock, Navigation, Calendar } from 'lucide-react'
import type { ServiceCentreWithDistance } from '../types/database.types'
import toast from 'react-hot-toast'

const TIME_SLOTS = ['09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM']

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-1">
      {[1,2,3,4,5].map(i => (
        <Star key={i} size={12} className={i <= Math.round(rating) ? 'text-brand-amber fill-brand-amber' : 'text-slate-600'} />
      ))}
      <span className="text-xs text-slate-400 ml-1">{rating.toFixed(1)}</span>
    </div>
  )
}

export default function ServiceCentres() {
  const { profile } = useAuthStore()
  const { appliances } = useAppliances()
  const [brandFilter, setBrandFilter] = useState('')
  const { centres, loading } = useServiceCentres(profile?.pincode ?? '600001', brandFilter || undefined)
  const [selected, setSelected] = useState<ServiceCentreWithDistance | null>(null)
  const [bookingMode, setBookingMode] = useState(false)
  const [bookingData, setBookingData] = useState({ applianceId: '', date: '', slot: '', notes: '' })
  const [booking, setBooking] = useState(false)
  const [MapComponents, setMapComponents] = useState<{ MapContainer: any; TileLayer: any; Marker: any; Popup: any } | null>(null)
  const [L, setL] = useState<any>(null)

  useEffect(() => {
    Promise.all([
      import('react-leaflet'),
      import('leaflet'),
      import('leaflet/dist/leaflet.css' as any),
    ]).then(([rl, leaflet]) => {
      setMapComponents({ MapContainer: rl.MapContainer, TileLayer: rl.TileLayer, Marker: rl.Marker, Popup: rl.Popup })
      const Leaflet = leaflet.default
      delete (Leaflet.Icon.Default.prototype as any)._getIconUrl
      Leaflet.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      })
      setL(Leaflet)
    })
  }, [])

  const brands = ['Samsung', 'LG', 'Daikin', 'Bosch', 'Whirlpool', 'Voltas', 'IFB', 'Haier', 'Sony']

  const handleBook = async () => {
    if (!profile || !selected || !bookingData.applianceId || !bookingData.date || !bookingData.slot) {
      toast.error('Please fill all booking details')
      return
    }
    setBooking(true)
    try {
      const { error } = await supabase.functions.invoke('book-appointment', {
        body: {
          applianceId: bookingData.applianceId,
          serviceCentreId: selected.id,
          scheduledAt: new Date(bookingData.date).toISOString(),
          slotTime: bookingData.slot,
          notes: bookingData.notes,
        },
      })
      if (error) throw error
      toast.success('Appointment booked!')
      setBookingMode(false)
      setSelected(null)
    } catch {
      // Fallback: direct insert
      await supabase.from('appointments').insert({
        user_id: profile.id,
        appliance_id: bookingData.applianceId,
        service_centre_id: selected.id,
        scheduled_at: new Date(bookingData.date).toISOString(),
        slot_time: bookingData.slot,
        notes: bookingData.notes,
        status: 'PENDING',
      })
      toast.success('Appointment booked!')
      setBookingMode(false)
      setSelected(null)
    }
    setBooking(false)
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-8rem)]">
      {/* Left panel */}
      <div className="lg:col-span-1 flex flex-col gap-4 overflow-hidden">
        {/* Filters */}
        <div className="bg-bg-card border border-border rounded-2xl p-4">
          <label className="block text-xs text-slate-400 mb-2">Filter by Brand</label>
          <select
            value={brandFilter}
            onChange={e => setBrandFilter(e.target.value)}
            className="w-full bg-bg-tertiary border border-border rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-blue"
          >
            <option value="">All Brands</option>
            {brands.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto space-y-3">
          {loading ? (
            [...Array(5)].map((_, i) => (
              <div key={i} className="bg-bg-card border border-border rounded-xl p-4 animate-pulse h-24" />
            ))
          ) : centres.map(c => (
            <div
              key={c.id}
              onClick={() => { setSelected(c); setBookingMode(false) }}
              className={`bg-bg-card border rounded-xl p-4 cursor-pointer transition-all ${
                selected?.id === c.id ? 'border-brand-blue' : 'border-border hover:border-border-strong'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <p className="font-medium text-white text-sm">{c.name}</p>
                  <StarRating rating={c.rating} />
                  <p className="text-xs text-slate-500 mt-1">{c.address}</p>
                  <div className="flex items-center gap-3 mt-2">
                    <span className="text-xs text-brand-teal flex items-center gap-1">
                      <Navigation size={10} /> {c.distanceKm.toFixed(1)} km
                    </span>
                    {c.is_authorized && (
                      <span className="text-xs text-brand-blue flex items-center gap-1">
                        <Shield size={10} /> Authorized
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Map + detail panel */}
      <div className="lg:col-span-2 flex flex-col gap-4">
        {/* Map */}
        <div className="bg-bg-card border border-border rounded-2xl overflow-hidden flex-1">
          {MapComponents && (
            <MapComponents.MapContainer
              center={[13.0827, 80.2707]}
              zoom={12}
              style={{ height: '100%', minHeight: '300px' }}
            >
              <MapComponents.TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; OpenStreetMap contributors'
              />
              {centres.map(c => (
                <MapComponents.Marker key={c.id} position={[c.latitude, c.longitude]}>
                  <MapComponents.Popup>
                    <div>
                      <strong>{c.name}</strong><br />
                      ⭐ {c.rating} ({c.review_count} reviews)<br />
                      📞 {c.phone}
                    </div>
                  </MapComponents.Popup>
                </MapComponents.Marker>
              ))}
            </MapComponents.MapContainer>
          )}
        </div>

        {/* Detail panel */}
        {selected && (
          <div className="bg-bg-card border border-border rounded-2xl p-6">
            {!bookingMode ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-display font-semibold text-white">{selected.name}</h3>
                    <StarRating rating={selected.rating} />
                    <p className="text-xs text-slate-400 mt-2 flex items-center gap-1.5"><MapPin size={12} /> {selected.address}</p>
                    <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5"><Phone size={12} /> {selected.phone}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-brand-teal">{selected.distanceKm.toFixed(1)} km away</span>
                    <p className="text-xs text-slate-500 mt-1">{selected.review_count} reviews</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {selected.brands.map(b => (
                    <span key={b} className="text-xs bg-bg-tertiary text-slate-300 px-2.5 py-1 rounded-full">{b}</span>
                  ))}
                </div>
                <button
                  onClick={() => setBookingMode(true)}
                  className="flex items-center gap-2 bg-brand-blue hover:bg-blue-500 text-white font-semibold px-5 py-2.5 rounded-xl transition-all"
                >
                  <Calendar size={16} /> Book Appointment
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <h3 className="font-display font-semibold text-white">Book at {selected.name}</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">Appliance</label>
                    <select
                      value={bookingData.applianceId}
                      onChange={e => setBookingData(d => ({ ...d, applianceId: e.target.value }))}
                      className="w-full bg-bg-tertiary border border-border rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-blue"
                    >
                      <option value="">Select appliance</option>
                      {appliances.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">Date</label>
                    <input
                      type="date"
                      value={bookingData.date}
                      min={new Date().toISOString().slice(0, 10)}
                      onChange={e => setBookingData(d => ({ ...d, date: e.target.value }))}
                      className="w-full bg-bg-tertiary border border-border rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-blue"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Time Slot</label>
                  <div className="flex flex-wrap gap-2">
                    {TIME_SLOTS.map(slot => (
                      <button
                        key={slot}
                        onClick={() => setBookingData(d => ({ ...d, slot }))}
                        className={`text-xs px-3 py-1.5 rounded-lg transition-all ${
                          bookingData.slot === slot
                            ? 'bg-brand-blue text-white'
                            : 'bg-bg-tertiary text-slate-400 hover:text-white border border-border'
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  value={bookingData.notes}
                  onChange={e => setBookingData(d => ({ ...d, notes: e.target.value }))}
                  placeholder="Notes (optional)"
                  rows={2}
                  className="w-full bg-bg-tertiary border border-border rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-brand-blue resize-none"
                />
                <div className="flex gap-3">
                  <button onClick={() => setBookingMode(false)} className="flex-1 border border-border text-slate-400 py-2.5 rounded-xl text-sm hover:text-white transition-all">Cancel</button>
                  <button onClick={handleBook} disabled={booking} className="flex-1 bg-brand-blue hover:bg-blue-500 text-white font-semibold py-2.5 rounded-xl transition-all disabled:opacity-50">
                    {booking ? 'Booking...' : 'Confirm Booking'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

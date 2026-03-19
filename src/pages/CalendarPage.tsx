import { useState, useEffect } from 'react'
import { Calendar, dateFnsLocalizer } from 'react-big-calendar'
import { format, parse, startOfWeek, getDay } from 'date-fns'
import { enUS } from 'date-fns/locale/en-US'
import 'react-big-calendar/lib/css/react-big-calendar.css'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../stores/authStore'
import type { Appointment, Reminder } from '../types/database.types'
import { Calendar as CalIcon, Clock, MapPin } from 'lucide-react'

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: () => startOfWeek(new Date(), { weekStartsOn: 1 }),
  getDay,
  locales: { 'en-US': enUS },
})

interface CalEvent {
  title: string
  start: Date
  end: Date
  type: 'appointment' | 'reminder'
  data: Appointment | Reminder
}

export default function CalendarPage() {
  const { profile } = useAuthStore()
  const [events, setEvents] = useState<CalEvent[]>([])
  const [selected, setSelected] = useState<CalEvent | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile?.id) return
    const fetch = async () => {
      const [apptRes, reminderRes] = await Promise.all([
        supabase.from('appointments').select('*').eq('user_id', profile.id),
        supabase.from('reminders').select('*').eq('user_id', profile.id),
      ])

      const apptEvents: CalEvent[] = ((apptRes.data ?? []) as Appointment[]).map(a => ({
        title: `Service Appointment · ${a.slot_time}`,
        start: new Date(a.scheduled_at),
        end: new Date(new Date(a.scheduled_at).getTime() + 60 * 60 * 1000),
        type: 'appointment',
        data: a,
      }))

      const reminderEvents: CalEvent[] = ((reminderRes.data ?? []) as Reminder[]).map(r => ({
        title: r.type.replace(/_/g, ' '),
        start: new Date(r.scheduled_at),
        end: new Date(new Date(r.scheduled_at).getTime() + 30 * 60 * 1000),
        type: 'reminder',
        data: r,
      }))

      setEvents([...apptEvents, ...reminderEvents])
      setLoading(false)
    }
    fetch()
  }, [profile?.id])

  const eventStyleGetter = (event: CalEvent) => ({
    style: {
      backgroundColor: event.type === 'appointment' ? '#4f8ef7' : '#f59e0b',
      border: 'none',
      borderRadius: '6px',
      color: 'white',
      fontSize: '12px',
    },
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded bg-brand-blue" />
          <span className="text-sm text-slate-400">Appointments</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded bg-brand-amber" />
          <span className="text-sm text-slate-400">Reminders</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 bg-bg-card border border-border rounded-2xl overflow-hidden" style={{ height: '70vh' }}>
          {loading ? (
            <div className="h-full flex items-center justify-center text-slate-400">Loading calendar...</div>
          ) : (
            <Calendar
              localizer={localizer}
              events={events}
              startAccessor="start"
              endAccessor="end"
              eventPropGetter={eventStyleGetter as any}
              onSelectEvent={(e) => setSelected(e as CalEvent)}
              style={{ height: '100%' }}
            />
          )}
        </div>

        <div className="space-y-4">
          <h3 className="font-display font-semibold text-white">Upcoming</h3>
          {events
            .filter(e => (e.start as Date) >= new Date())
            .sort((a, b) => (a.start as Date).getTime() - (b.start as Date).getTime())
            .slice(0, 5)
            .map((e, i) => (
              <div key={i} className="bg-bg-card border border-border rounded-xl p-4 cursor-pointer hover:border-brand-blue/50 transition-all"
                onClick={() => setSelected(e)}>
                <div className={`text-xs font-medium mb-1 ${e.type === 'appointment' ? 'text-brand-blue' : 'text-brand-amber'}`}>
                  {e.type === 'appointment' ? '🔧 Service' : '🔔 Reminder'}
                </div>
                <p className="text-sm text-white font-medium">{e.title}</p>
                <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                  <Clock size={10} />
                  {format(e.start as Date, 'MMM d, h:mm a')}
                </p>
              </div>
            ))}
          {events.filter(e => (e.start as Date) >= new Date()).length === 0 && (
            <div className="text-center py-8 text-slate-500 text-sm">
              <CalIcon size={28} className="mx-auto mb-2 opacity-30" />
              No upcoming events
            </div>
          )}
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={() => setSelected(null)}>
          <div className="bg-bg-card border border-border rounded-2xl p-6 w-full max-w-sm" onClick={e => e.stopPropagation()}>
            <h3 className="font-display font-semibold text-white mb-4">{selected.title}</h3>
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-2 text-slate-400">
                <Clock size={14} />
                {format(selected.start as Date, 'MMMM d, yyyy · h:mm a')}
              </div>
              {selected.type === 'appointment' && (
                <div className={`px-2.5 py-1 rounded-full text-xs font-medium inline-flex w-fit ${
                  (selected.data as Appointment).status === 'CONFIRMED' ? 'bg-green-500/10 text-green-400' :
                  (selected.data as Appointment).status === 'PENDING' ? 'bg-amber-500/10 text-amber-400' :
                  'bg-slate-500/10 text-slate-400'
                }`}>
                  {(selected.data as Appointment).status}
                </div>
              )}
            </div>
            <button onClick={() => setSelected(null)} className="mt-5 w-full border border-border text-slate-400 py-2 rounded-xl text-sm hover:text-white transition-all">Close</button>
          </div>
        </div>
      )}
    </div>
  )
}

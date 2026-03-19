import { Bell, Search } from 'lucide-react'
import { useState } from 'react'
import { useNotificationStore } from '../../stores/notificationStore'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../stores/authStore'

export function Topbar({ title }: { title: string }) {
  const { unreadCount, notifications, markRead } = useNotificationStore()
  const { profile } = useAuthStore()
  const [showNotifs, setShowNotifs] = useState(false)

  const handleMarkRead = async (id: string) => {
    markRead(id)
    await supabase.from('notifications').update({ read: true }).eq('id', id)
  }

  return (
    <header className="h-16 bg-bg-secondary border-b border-border flex items-center px-6 gap-4 sticky top-0 z-20">
      <h2 className="font-display font-semibold text-lg text-white flex-1">{title}</h2>

      <div className="relative">
        <button
          onClick={() => setShowNotifs(!showNotifs)}
          className="relative p-2 rounded-lg hover:bg-bg-tertiary transition-all text-slate-400 hover:text-white"
        >
          <Bell size={20} />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-brand-blue rounded-full text-xs text-white flex items-center justify-center font-bold">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        {showNotifs && (
          <div className="absolute right-0 top-12 w-80 bg-bg-card border border-border rounded-xl shadow-2xl z-50 max-h-96 overflow-y-auto">
            <div className="p-4 border-b border-border">
              <h3 className="font-semibold text-white text-sm">Notifications</h3>
            </div>
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-slate-500 text-sm">No notifications</div>
            ) : (
              notifications.slice(0, 15).map(n => (
                <div
                  key={n.id}
                  onClick={() => handleMarkRead(n.id)}
                  className={`p-4 border-b border-border/50 cursor-pointer hover:bg-bg-tertiary transition-all ${!n.read ? 'bg-brand-blue/5' : ''}`}
                >
                  <div className="flex items-start gap-3">
                    {!n.read && <div className="w-2 h-2 rounded-full bg-brand-blue mt-1.5 flex-shrink-0" />}
                    <div className={!n.read ? '' : 'ml-5'}>
                      <p className="text-sm font-medium text-white">{n.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{n.body}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-blue to-brand-purple flex items-center justify-center text-white text-sm font-bold">
        {profile?.name?.[0]?.toUpperCase() ?? 'U'}
      </div>
    </header>
  )
}

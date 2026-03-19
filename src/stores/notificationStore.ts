import { create } from 'zustand'
import type { Notification } from '../types/database.types'

interface NotificationStore {
  notifications: Notification[]
  unreadCount: number
  setNotifications: (notifications: Notification[]) => void
  markRead: (id: string) => void
  addNotification: (notification: Notification) => void
}

export const useNotificationStore = create<NotificationStore>((set) => ({
  notifications: [],
  unreadCount: 0,
  setNotifications: (notifications) => set({
    notifications,
    unreadCount: notifications.filter(n => !n.read).length,
  }),
  markRead: (id) => set((state) => {
    const notifications = state.notifications.map(n => n.id === id ? { ...n, read: true } : n)
    return { notifications, unreadCount: notifications.filter(n => !n.read).length }
  }),
  addNotification: (notification) => set((state) => {
    const notifications = [notification, ...state.notifications]
    return { notifications, unreadCount: notifications.filter(n => !n.read).length }
  }),
}))

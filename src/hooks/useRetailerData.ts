import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import type { RetailerCustomer, Appointment } from '../types/database.types'
import { DEMO_RETAILER_CUSTOMERS } from '../data/demoData'

export function useRetailerData(retailerId: string) {
  const [customers, setCustomers] = useState<RetailerCustomer[]>([])
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ total: 0, active: 0, expiringSoon: 0, expired: 0 })

  useEffect(() => {
    if (!retailerId) return
    const fetch = async () => {
      const [customersRes, apptRes] = await Promise.all([
        supabase.from('retailer_customers').select('*').eq('retailer_id', retailerId).limit(2000),
        supabase.from('appointments').select('*').eq('user_id', retailerId).order('scheduled_at', { ascending: false }).limit(50),
      ])
      // Use real data if available, else use demo dataset
      const cust = (customersRes.data && customersRes.data.length > 0)
        ? (customersRes.data as RetailerCustomer[])
        : (DEMO_RETAILER_CUSTOMERS as RetailerCustomer[])

      setCustomers(cust)
      setAppointments((apptRes.data ?? []) as Appointment[])
      setStats({
        total: cust.length,
        active: cust.filter(c => c.warranty_status === 'ACTIVE').length,
        expiringSoon: cust.filter(c => c.warranty_status === 'EXPIRING_SOON').length,
        expired: cust.filter(c => c.warranty_status === 'EXPIRED').length,
      })
      setLoading(false)
    }
    fetch()
  }, [retailerId])

  return { customers, appointments, loading, stats }
}

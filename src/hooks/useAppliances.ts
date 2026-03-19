import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import type { Appliance } from '../types/database.types'
import { DEMO_APPLIANCES } from '../data/demoData'

export function useAppliances() {
  const [appliances, setAppliances] = useState<Appliance[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetch = async () => {
      const { data, error } = await supabase
        .from('appliances')
        .select('*')
        .order('created_at', { ascending: false })
      // Use real data if available, otherwise show demo data
      const result = (data && data.length > 0) ? data as Appliance[] : DEMO_APPLIANCES as Appliance[]
      setAppliances(result)
      setLoading(false)
    }
    fetch()
  }, [])

  const addAppliance = async (appliance: Partial<Appliance>) => {
    const { data } = await supabase.from('appliances').insert(appliance).select().single()
    if (data) setAppliances(prev => [data as Appliance, ...prev])
    return data
  }

  const deleteAppliance = async (id: string) => {
    await supabase.from('appliances').delete().eq('id', id)
    setAppliances(prev => prev.filter(a => a.id !== id))
  }

  return { appliances, loading, addAppliance, deleteAppliance }
}

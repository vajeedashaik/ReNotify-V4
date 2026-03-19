import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { IotReading } from '../types/database.types'

export function useIoTRealtime(applianceId: string) {
  const [latestReading, setLatestReading] = useState<IotReading | null>(null)
  const [isLive, setIsLive] = useState(false)
  const [readings, setReadings] = useState<IotReading[]>([])

  useEffect(() => {
    if (!applianceId) return

    // Load initial readings
    supabase
      .from('iot_readings')
      .select('*')
      .eq('appliance_id', applianceId)
      .order('timestamp', { ascending: false })
      .limit(50)
      .then(({ data }) => {
        if (data) {
          setReadings(data as IotReading[])
          if (data[0]) setLatestReading(data[0] as IotReading)
        }
      })

    const channel = supabase
      .channel(`iot-${applianceId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'iot_readings',
          filter: `appliance_id=eq.${applianceId}`,
        },
        (payload) => {
          setLatestReading(payload.new as IotReading)
          setReadings(prev => [payload.new as IotReading, ...prev].slice(0, 50))
          setIsLive(true)
          setTimeout(() => setIsLive(false), 3000)
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [applianceId])

  return { latestReading, isLive, readings }
}

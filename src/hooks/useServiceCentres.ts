import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import type { ServiceCentreWithDistance } from '../types/database.types'
import { haversineDistance, PINCODE_COORDS } from '../utils/proximity'

export function useServiceCentres(userPincode: string, brandFilter?: string) {
  const [centres, setCentres] = useState<ServiceCentreWithDistance[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetch = async () => {
      setLoading(true)
      let query = supabase.from('service_centres').select('*').eq('is_active', true)
      if (brandFilter) {
        query = query.contains('brands', [brandFilter])
      }
      const { data } = await query
      const userCoords = PINCODE_COORDS[userPincode] ?? { lat: 13.0827, lng: 80.2707 }
      const withDistance = ((data ?? []) as ServiceCentreWithDistance[]).map(sc => ({
        ...sc,
        distanceKm: haversineDistance(userCoords.lat, userCoords.lng, sc.latitude, sc.longitude),
      })).sort((a, b) => a.distanceKm - b.distanceKm)
      setCentres(withDistance)
      setLoading(false)
    }
    fetch()
  }, [userPincode, brandFilter])

  return { centres, loading }
}

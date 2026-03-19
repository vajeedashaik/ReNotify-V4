import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import type { ServiceCentreWithDistance } from '../types/database.types'
import { haversineDistance, PINCODE_COORDS } from '../utils/proximity'
import { DEMO_SERVICE_CENTRES } from '../data/demoData'

// City centre coordinates for cities in demo dataset
const CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  'Bengaluru': { lat: 12.9716, lng: 77.5946 },
  'Bangalore': { lat: 12.9716, lng: 77.5946 },
  'Mumbai': { lat: 19.0760, lng: 72.8777 },
  'Delhi': { lat: 28.6139, lng: 77.2090 },
  'Chennai': { lat: 13.0827, lng: 80.2707 },
  'Hyderabad': { lat: 17.3850, lng: 78.4867 },
  'Pune': { lat: 18.5204, lng: 73.8567 },
  'Kolkata': { lat: 22.5726, lng: 88.3639 },
  'Ahmedabad': { lat: 23.0225, lng: 72.5714 },
  'Jaipur': { lat: 26.9124, lng: 75.7873 },
  'Noida': { lat: 28.5355, lng: 77.3910 },
}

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

      let source: ServiceCentreWithDistance[]
      if (data && data.length > 0) {
        source = data as ServiceCentreWithDistance[]
      } else {
        // Fall back to demo data, apply brand filter if needed
        source = brandFilter
          ? DEMO_SERVICE_CENTRES.filter(sc => sc.brands.includes(brandFilter)) as ServiceCentreWithDistance[]
          : DEMO_SERVICE_CENTRES as ServiceCentreWithDistance[]
      }

      const userCoords = PINCODE_COORDS[userPincode] ?? { lat: 12.9716, lng: 77.5946 }
      const withDistance = source.map(sc => ({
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

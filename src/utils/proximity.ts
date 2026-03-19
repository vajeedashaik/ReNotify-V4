export const PINCODE_COORDS: Record<string, { lat: number; lng: number; area: string }> = {
  '600001': { lat: 13.0827, lng: 80.2707, area: 'George Town' },
  '600002': { lat: 13.0878, lng: 80.2785, area: 'Mint' },
  '600004': { lat: 13.0569, lng: 80.2425, area: 'Nungambakkam' },
  '600006': { lat: 13.0524, lng: 80.2498, area: 'Egmore' },
  '600010': { lat: 13.0732, lng: 80.2609, area: 'Royapuram' },
  '600014': { lat: 13.0418, lng: 80.2341, area: 'T. Nagar' },
  '600017': { lat: 13.0569, lng: 80.2425, area: 'Kodambakkam' },
  '600018': { lat: 13.0493, lng: 80.2322, area: 'Saidapet' },
  '600020': { lat: 13.0012, lng: 80.2565, area: 'Adyar' },
  '600024': { lat: 13.0359, lng: 80.2497, area: 'Mandaveli' },
  '600028': { lat: 13.0368, lng: 80.2676, area: 'Mylapore' },
  '600029': { lat: 13.0221, lng: 80.2491, area: 'Besant Nagar' },
  '600032': { lat: 13.0067, lng: 80.2206, area: 'Guindy' },
  '600033': { lat: 13.0359, lng: 80.1573, area: 'Porur' },
  '600035': { lat: 13.0850, lng: 80.2101, area: 'Anna Nagar' },
  '600040': { lat: 13.0900, lng: 80.2050, area: 'Anna Nagar West' },
  '600042': { lat: 12.9815, lng: 80.2180, area: 'Velachery' },
  '600044': { lat: 12.9249, lng: 80.1000, area: 'Tambaram' },
  '600061': { lat: 13.0535, lng: 80.2480, area: 'Ashok Nagar' },
  '600078': { lat: 13.1067, lng: 80.1734, area: 'Ambattur' },
}

export function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLng = (lng2 - lng1) * Math.PI / 180
  const a = Math.sin(dLat/2)**2 +
    Math.cos(lat1 * Math.PI/180) * Math.cos(lat2 * Math.PI/180) * Math.sin(dLng/2)**2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
}

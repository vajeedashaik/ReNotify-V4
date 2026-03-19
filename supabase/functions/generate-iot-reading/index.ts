import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

const BASELINES: Record<string, Record<string, [number, number]>> = {
  REFRIGERATOR: { temperature: [3, 8], rpm: [2800, 3200], power_draw: [130, 160], vibration: [0.1, 0.5] },
  WASHING_MACHINE: { rpm: [1420, 1450], vibration: [0.5, 1.5], power_draw: [500, 600] },
  AIR_CONDITIONER: { rpm: [2800, 3200], vibration: [0.3, 1.0], power_draw: [1200, 1600] },
  MICROWAVE: { power_draw: [850, 950], vibration: [0.1, 0.3] },
}

function noise(val: number, pct = 0.08) { return val * (1 + (Math.random() * 2 - 1) * pct) }
function rand(a: number, b: number) { return a + Math.random() * (b - a) }

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const { applianceId } = await req.json()
    const { data: appliance } = await supabase.from('appliances').select('*').eq('id', applianceId).single()
    if (!appliance) return new Response(JSON.stringify({ error: 'Not found' }), { status: 404, headers: corsHeaders })

    const baselines = BASELINES[appliance.category] ?? BASELINES.REFRIGERATOR
    const reading: Record<string, unknown> = {
      appliance_id: applianceId,
      user_id: appliance.user_id,
      error_codes: [],
    }

    for (const [metric, [min, max]] of Object.entries(baselines)) {
      reading[metric] = noise(rand(min, max))
    }

    // Detect faults
    const faults: string[] = []
    if (appliance.category === 'REFRIGERATOR' && (reading.temperature as number) > 9) faults.push('Temperature above threshold')
    if (appliance.category === 'WASHING_MACHINE' && (reading.vibration as number) > 2.5) faults.push('Drum bearing wear detected')
    if (appliance.category === 'AIR_CONDITIONER' && (reading.rpm as number) < 2400) faults.push('Compressor RPM below spec')
    reading.error_codes = faults

    // Health score
    const ageYears = (Date.now() - new Date(appliance.purchase_date).getTime()) / (1000 * 60 * 60 * 24 * 365)
    let health = 100
    if (ageYears > 5) health -= 20
    else if (ageYears > 3) health -= 10
    health -= faults.length * 12
    health = Math.max(5, health)

    // Risk score
    let risk = 10
    risk += Math.max(0, ageYears - 2) * 5
    risk += faults.length * 15
    risk = Math.min(95, Math.round(risk))

    reading.health_score = Math.round(health)
    reading.risk_score = risk

    const { data: inserted } = await supabase.from('iot_readings').insert(reading).select().single()
    await supabase.from('appliances').update({ health_score: reading.health_score }).eq('id', applianceId)

    if (faults.length > 0) {
      await supabase.from('notifications').insert({
        user_id: appliance.user_id,
        title: `Fault detected: ${appliance.name}`,
        body: faults.join(', '),
        type: 'IOT_FAULT_DETECTED',
      })
    }

    return new Response(JSON.stringify(inserted), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: corsHeaders })
  }
})

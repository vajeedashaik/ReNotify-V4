import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

const BASE_PREMIUMS: Record<string, number> = {
  REFRIGERATOR: 800, WASHING_MACHINE: 600, AIR_CONDITIONER: 1200, MICROWAVE: 500, OTHER: 500
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const url = new URL(req.url)
    const applianceId = url.searchParams.get('applianceId') ?? (await req.json()).applianceId
    const { data: appliance } = await supabase.from('appliances').select('*').eq('id', applianceId).single()
    const { data: reading } = await supabase.from('iot_readings').select('*').eq('appliance_id', applianceId).order('timestamp', { ascending: false }).limit(1).single()

    const ageYears = appliance ? (Date.now() - new Date(appliance.purchase_date).getTime()) / (1000 * 60 * 60 * 24 * 365) : 0
    const riskScore = reading?.risk_score ?? 30
    const base = BASE_PREMIUMS[appliance?.category ?? 'OTHER'] ?? 500
    const premium = Math.round(base * (1 + riskScore / 100) / 10) * 10

    const factors = [
      { factor: 'Device age', value: `${ageYears.toFixed(1)} years`, impact: ageYears > 5 ? 'high' : ageYears > 3 ? 'medium' : 'low' },
      { factor: 'Active faults', value: reading?.error_codes?.length ? `${reading.error_codes.length} faults` : 'None', impact: (reading?.error_codes?.length ?? 0) > 0 ? 'high' : 'low' },
      { factor: 'Power consumption', value: 'Normal', impact: 'low' },
    ]

    return new Response(JSON.stringify({ riskScore, riskLabel: riskScore > 60 ? 'High' : riskScore > 30 ? 'Medium' : 'Low', insurancePremium: premium, factors, latestReading: reading }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: corsHeaders })
  }
})

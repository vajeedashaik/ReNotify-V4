import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const authHeader = req.headers.get('Authorization')!
    const { data: { user } } = await supabase.auth.getUser(authHeader.replace('Bearer ', ''))
    if (!user) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders })

    const { applianceId, serviceCentreId, scheduledAt, slotTime, notes } = await req.json()
    const { data: sc } = await supabase.from('service_centres').select('name').eq('id', serviceCentreId).single()
    const { data: appt } = await supabase.from('appointments').insert({
      user_id: user.id, appliance_id: applianceId, service_centre_id: serviceCentreId,
      scheduled_at: scheduledAt, slot_time: slotTime, notes, status: 'PENDING'
    }).select().single()

    await supabase.from('notifications').insert({
      user_id: user.id,
      title: 'Appointment Booked',
      body: `Your appointment at ${sc?.name ?? 'service centre'} has been confirmed.`,
      type: 'APPOINTMENT',
    })

    return new Response(JSON.stringify(appt), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: corsHeaders })
  }
})

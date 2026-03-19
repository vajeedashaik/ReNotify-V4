import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  const { data: reminders } = await supabase.from('reminders').select('*, appliances(name), profiles(email, name)')
    .eq('sent', false).lte('scheduled_at', new Date().toISOString())

  let processed = 0
  for (const r of (reminders ?? [])) {
    const applianceName = (r as any).appliances?.name ?? 'your appliance'
    const mockEmail = Deno.env.get('MOCK_EMAIL') === 'true'
    if (mockEmail) {
      console.log(`[MOCK EMAIL] To: ${(r as any).profiles?.email} — ${r.type}: ${applianceName}`)
    }
    await supabase.from('reminders').update({ sent: true }).eq('id', r.id)
    await supabase.from('notifications').insert({
      user_id: r.user_id,
      title: r.type.replace(/_/g, ' '),
      body: `Reminder for ${applianceName}`,
      type: r.type,
    })
    processed++
  }

  return new Response(JSON.stringify({ processed }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
})

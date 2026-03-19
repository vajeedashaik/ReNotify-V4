import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const authHeader = req.headers.get('Authorization')!
    const { data: { user } } = await supabase.auth.getUser(authHeader.replace('Bearer ', ''))
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user?.id ?? '').single()
    if (profile?.role !== 'RETAILER') return new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403, headers: corsHeaders })

    const { data: customers } = await supabase.from('retailer_customers').select('*').eq('retailer_id', user!.id)
    const headers = 'Name,Phone,Pincode,Appliance,Model,Brand,Purchase Date,Warranty Expiry,Status'
    const rows = (customers ?? []).map(c =>
      `${c.customer_name},${c.phone},${c.pincode},${c.appliance_name},${c.appliance_model},${c.brand},${c.purchase_date},${c.warranty_expiry},${c.warranty_status}`
    )
    const csv = [headers, ...rows].join('\n')
    const date = new Date().toISOString().slice(0, 10)
    return new Response(csv, {
      headers: { ...corsHeaders, 'Content-Type': 'text/csv', 'Content-Disposition': `attachment; filename="customers-${date}.csv"` }
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: corsHeaders })
  }
})

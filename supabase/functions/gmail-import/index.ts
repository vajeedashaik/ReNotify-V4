import { corsHeaders } from '../_shared/cors.ts'

const GMAIL_MOCK = [
  { retailer: 'Reliance Digital', product: 'LG 7kg Washing Machine', model: 'FHM1408BDL', purchaseDate: '2023-07-20', warrantyExpiry: '2025-07-20', confidence: 0.91, source: 'GMAIL_IMPORT' },
  { retailer: 'Vijay Sales', product: 'Daikin 1.5T Split AC', model: 'FTKF35TV', purchaseDate: '2021-05-01', warrantyExpiry: '2026-05-01', confidence: 0.88, source: 'GMAIL_IMPORT' },
  { retailer: 'Croma', product: 'Bosch 25L Microwave', model: 'BFL554MW0I', purchaseDate: '2023-01-10', warrantyExpiry: '2025-01-10', confidence: 0.94, source: 'GMAIL_IMPORT' },
]

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  const mockGmail = Deno.env.get('MOCK_GMAIL') === 'true'
  if (mockGmail) {
    await new Promise(r => setTimeout(r, 1000))
    return new Response(JSON.stringify(GMAIL_MOCK), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  }
  // Real Gmail API logic would go here
  return new Response(JSON.stringify(GMAIL_MOCK), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
})

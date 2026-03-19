import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
)

const OCR_FIXTURE = {
  retailer: 'Croma Retail Ltd, Chennai',
  billNo: 'CRM-2023-0077421',
  purchaseDate: '2022-03-15',
  product: 'Samsung 253L Double Door Refrigerator',
  model: 'RT28T3122S8',
  amount: '23990',
  warrantyPeriod: '2 Years',
  warrantyExpiry: '2024-03-15',
  serialNumber: 'SN8823041KL',
  confidence: 0.97,
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const authHeader = req.headers.get('Authorization')!
    const { data: { user } } = await supabase.auth.getUser(authHeader.replace('Bearer ', ''))
    if (!user) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders })

    const formData = await req.formData()
    const file = formData.get('file') as File

    let imageUrl = ''
    if (file) {
      const ext = file.name.split('.').pop() ?? 'jpg'
      const path = `${user.id}/${Date.now()}.${ext}`
      const { data: upload } = await supabase.storage
        .from('bill-images')
        .upload(path, await file.arrayBuffer(), { contentType: file.type, upsert: false })
      if (upload) {
        const { data: signed } = await supabase.storage.from('bill-images').createSignedUrl(upload.path, 3600)
        imageUrl = signed?.signedUrl ?? ''
      }
    }

    const mockOcr = Deno.env.get('MOCK_OCR') === 'true'
    if (mockOcr) {
      await new Promise(r => setTimeout(r, 1500))
      return new Response(JSON.stringify({ imageUrl, extractedData: OCR_FIXTURE, confidence: OCR_FIXTURE.confidence }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // Real Vision API
    const apiKey = Deno.env.get('GOOGLE_CLOUD_API_KEY')!
    const visionRes = await fetch(`https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requests: [{ image: { source: { imageUri: imageUrl } }, features: [{ type: 'TEXT_DETECTION' }] }]
      })
    })
    const visionData = await visionRes.json()
    const text = visionData.responses?.[0]?.fullTextAnnotation?.text ?? ''
    const extracted = parseOcrText(text)

    return new Response(JSON.stringify({ imageUrl, extractedData: extracted, confidence: 0.85 }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: corsHeaders })
  }
})

function parseOcrText(text: string) {
  const dateMatch = text.match(/(\d{2}[\/\-]\d{2}[\/\-]\d{4})/)
  const amountMatch = text.match(/[₹Rs\.]+\s*(\d+[,\d]*)/)
  const warrantyMatch = text.match(/(\d+)\s*[Yy]ear/)
  const modelMatch = text.match(/[A-Z]{2,}[0-9]{3,}[A-Z0-9]*/)?.[0]
  return {
    purchaseDate: dateMatch?.[1],
    amount: amountMatch?.[1]?.replace(',', ''),
    warrantyPeriod: warrantyMatch ? `${warrantyMatch[1]} Year${parseInt(warrantyMatch[1]) > 1 ? 's' : ''}` : '1 Year',
    model: modelMatch,
    confidence: 0.85,
  }
}

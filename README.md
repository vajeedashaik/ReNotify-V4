# ReNotify — Smart Appliance Lifecycle Manager

A full-stack SaaS platform for managing home appliances with OCR bill scanning, service booking, IoT monitoring, and warranty tracking.

## Tech Stack
- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS + shadcn/ui
- **Backend**: Supabase (PostgreSQL, Auth, Storage, Edge Functions, Realtime)
- **Charts**: Recharts | **Maps**: Leaflet.js | **Calendar**: react-big-calendar

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.local.example .env.local
# Fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY from Supabase dashboard

# 3. Link Supabase project
supabase login
supabase link --project-ref your-project-ref

# 4. Run database migrations
supabase db push

# 5. Set Edge Function secrets
supabase secrets set MOCK_OCR=true MOCK_GMAIL=true MOCK_EMAIL=true MOCK_IOT=true

# 6. Deploy Edge Functions
supabase functions deploy scan-bill
supabase functions deploy gmail-import
supabase functions deploy generate-iot-reading
supabase functions deploy get-risk-score
supabase functions deploy book-appointment
supabase functions deploy send-reminder
supabase functions deploy retailer-export

# 7. Run seed script
SUPABASE_URL=your-url SUPABASE_SERVICE_ROLE_KEY=your-key npx ts-node supabase/seed/seed.ts

# 8. Start dev server
npm run dev
```

App runs at: http://localhost:5173

## Demo Accounts
| Role | Email | Password |
|------|-------|----------|
| Consumer | priya@renotify.in | password123 |
| Retailer | croma@renotify.in | password123 |

## Features
- **Bill Scanner**: OCR + Gmail import → auto-populate appliance warranty details
- **Service Centres**: Map view + proximity search + appointment booking
- **IoT Health**: Real-time sensor monitoring with Supabase Realtime
- **Retailer Dashboard**: 40k customer database + warranty analytics + CSV export
- **Calendar**: Unified view of appointments + reminders

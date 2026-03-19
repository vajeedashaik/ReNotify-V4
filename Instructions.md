# RENOTIFY — Full Stack Build Prompt (Supabase Edition)
> Copy this entire prompt into your AI IDE (Cursor, Windsurf, Bolt, v0, etc.)

---

## PROJECT OVERVIEW

You are building **Renotify** — a full-stack smart appliance lifecycle management platform built entirely on Supabase. It is a B2C + B2B SaaS product with three core components:

- **Component 1**: Bill scanner with OCR + Gmail import → warranty/service reminders
- **Component 2**: Service centre marketplace with dual dashboards (customer + retailer) + appointment booking
- **Component 3**: IoT device health monitor with synthetic sensor data + live Realtime updates + insurance risk scoring

**Architecture**: React 18 frontend + Supabase for everything on the backend — PostgreSQL database, Auth, Storage, Edge Functions, and Realtime. No Express.js. No separate backend server. No Docker needed for local dev.

---

## TECH STACK

### Frontend
- **Framework**: React 18 + TypeScript
- **Build tool**: Vite
- **Routing**: React Router v6
- **State management**: Zustand
- **Styling**: Tailwind CSS + shadcn/ui
- **Charts**: Recharts
- **Maps**: Leaflet.js + React-Leaflet (OpenStreetMap — no API key)
- **Calendar**: react-big-calendar
- **Forms**: React Hook Form + Zod
- **Data fetching**: `@supabase/supabase-js` directly (no Axios/React Query needed — use Supabase's built-in realtime subscriptions and client)
- **Notifications**: react-hot-toast

### Backend (all Supabase)
- **Database**: Supabase PostgreSQL (with Row Level Security)
- **Auth**: Supabase Auth (email+password + Google OAuth for Gmail)
- **Storage**: Supabase Storage (bill images bucket)
- **API**: Supabase Edge Functions (Deno runtime, TypeScript)
- **Realtime**: Supabase Realtime (live IoT readings channel)
- **Background jobs**: Supabase pg_cron extension (scheduled SQL jobs for reminders)
- **OCR**: Google Cloud Vision API called from Edge Function (mock with fixture in dev)

### Dev Tools
- **Supabase CLI**: for local dev, migrations, edge function deployment
- **Linting**: ESLint + Prettier
- **Testing**: Vitest

---

## FOLDER STRUCTURE

```
renotify/
├── src/                              # React frontend
│   ├── components/
│   │   ├── ui/                       # shadcn/ui base components
│   │   ├── layout/                   # Sidebar, Topbar, AppShell
│   │   ├── bills/                    # Component 1 UI pieces
│   │   ├── service/                  # Component 2 UI pieces
│   │   └── iot/                      # Component 3 UI pieces
│   ├── pages/
│   │   ├── Dashboard.tsx
│   │   ├── BillScanner.tsx
│   │   ├── ServiceCentres.tsx
│   │   ├── IoTHealth.tsx
│   │   ├── RetailerDashboard.tsx
│   │   ├── Login.tsx
│   │   └── Register.tsx
│   ├── stores/                       # Zustand stores
│   │   ├── authStore.ts
│   │   ├── applianceStore.ts
│   │   └── notificationStore.ts
│   ├── hooks/
│   │   ├── useAppliances.ts
│   │   ├── useIoTRealtime.ts         # Supabase Realtime hook
│   │   ├── useServiceCentres.ts
│   │   └── useRetailerData.ts
│   ├── lib/
│   │   └── supabase.ts               # Supabase client singleton
│   ├── types/
│   │   └── database.types.ts         # Auto-generated from Supabase CLI
│   └── utils/
│       ├── proximity.ts              # Haversine distance
│       └── healthScore.ts            # Health + risk score calculators
│
├── supabase/
│   ├── migrations/                   # SQL migration files
│   │   ├── 001_initial_schema.sql
│   │   ├── 002_rls_policies.sql
│   │   ├── 003_seed_service_centres.sql
│   │   ├── 004_pg_cron_jobs.sql
│   │   └── 005_realtime_setup.sql
│   ├── functions/                    # Edge Functions (Deno)
│   │   ├── scan-bill/
│   │   │   └── index.ts
│   │   ├── gmail-import/
│   │   │   └── index.ts
│   │   ├── generate-iot-reading/
│   │   │   └── index.ts
│   │   ├── get-risk-score/
│   │   │   └── index.ts
│   │   ├── book-appointment/
│   │   │   └── index.ts
│   │   ├── send-reminder/
│   │   │   └── index.ts
│   │   └── retailer-export/
│   │       └── index.ts
│   └── seed/
│       └── seed.ts                   # Seed script (run locally)
│
├── .env.local
├── vite.config.ts
├── tailwind.config.ts
└── package.json
```

---

## SUPABASE CLIENT SETUP

`src/lib/supabase.ts`:
```typescript
import { createClient } from '@supabase/supabase-js'
import type { Database } from '../types/database.types'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
})
```

---

## DATABASE SCHEMA (SQL Migrations)

### Migration 001 — Initial Schema

```sql
-- Enable required extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pg_cron";

-- Enum types
create type user_role as enum ('CONSUMER', 'RETAILER', 'ADMIN');
create type appliance_category as enum (
  'REFRIGERATOR', 'WASHING_MACHINE', 'AIR_CONDITIONER',
  'MICROWAVE', 'TELEVISION', 'DISHWASHER', 'OTHER'
);
create type iot_platform as enum (
  'TUYA', 'SAMSUNG_SMARTTHINGS', 'LG_THINQ', 'BOSCH_HOME_CONNECT'
);
create type appointment_status as enum ('PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED');
create type bill_source as enum ('MANUAL_SCAN', 'GMAIL_IMPORT');
create type reminder_type as enum (
  'SERVICE_DUE', 'WARRANTY_EXPIRY', 'WARRANTY_EXPIRED', 'IOT_FAULT_DETECTED'
);

-- Profiles table (extends Supabase auth.users)
create table profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  email text not null,
  name text not null,
  phone text,
  pincode text not null,
  address text,
  role user_role default 'CONSUMER',
  created_at timestamptz default now()
);

-- Appliances
create table appliances (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  name text not null,
  brand text not null,
  model text not null,
  category appliance_category not null,
  serial_number text,
  purchase_date date not null,
  warranty_expiry_date date not null,
  warranty_years int not null,
  last_service_date date,
  service_interval_months int default 12,
  pincode text not null,
  bill_image_url text,
  ocr_data jsonb,
  iot_connected boolean default false,
  iot_device_id text,
  iot_platform iot_platform,
  health_score int default 100,
  created_at timestamptz default now()
);

-- Bills
create table bills (
  id uuid default uuid_generate_v4() primary key,
  appliance_id uuid references appliances(id) on delete cascade not null,
  user_id uuid references profiles(id) on delete cascade not null,
  image_url text not null,
  raw_ocr_text text,
  extracted_data jsonb not null,
  confidence float not null,
  source bill_source not null,
  created_at timestamptz default now()
);

-- Service centres
create table service_centres (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  brand text,
  brands text[] default '{}',
  address text not null,
  pincode text not null,
  city text not null default 'Chennai',
  latitude float not null,
  longitude float not null,
  phone text not null,
  email text,
  rating float default 0,
  review_count int default 0,
  is_authorized boolean default false,
  is_active boolean default true,
  retailer_id uuid references profiles(id),
  created_at timestamptz default now()
);

-- Appointments
create table appointments (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  appliance_id uuid references appliances(id) on delete cascade not null,
  service_centre_id uuid references service_centres(id) not null,
  scheduled_at timestamptz not null,
  slot_time text not null,
  status appointment_status default 'PENDING',
  notes text,
  created_at timestamptz default now()
);

-- IoT readings
create table iot_readings (
  id uuid default uuid_generate_v4() primary key,
  appliance_id uuid references appliances(id) on delete cascade not null,
  user_id uuid references profiles(id) on delete cascade not null,
  timestamp timestamptz default now(),
  temperature float,
  vibration float,
  power_draw float,
  rpm float,
  error_codes text[] default '{}',
  raw_payload jsonb,
  health_score int not null,
  risk_score int not null
);

-- Reminders
create table reminders (
  id uuid default uuid_generate_v4() primary key,
  appliance_id uuid references appliances(id) on delete cascade not null,
  user_id uuid references profiles(id) on delete cascade not null,
  type reminder_type not null,
  scheduled_at timestamptz not null,
  sent boolean default false,
  channel text default 'EMAIL',
  created_at timestamptz default now()
);

-- Retailer customers (40k synthetic rows for B2B dashboard)
create table retailer_customers (
  id uuid default uuid_generate_v4() primary key,
  retailer_id uuid references profiles(id) on delete cascade not null,
  customer_name text not null,
  phone text not null,
  pincode text not null,
  appliance_name text not null,
  appliance_model text not null,
  brand text not null,
  purchase_date date not null,
  warranty_expiry date not null,
  warranty_status text not null,
  created_at timestamptz default now()
);

-- Notifications
create table notifications (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  title text not null,
  body text not null,
  type text not null,
  read boolean default false,
  created_at timestamptz default now()
);

-- Indexes for performance
create index idx_appliances_user_id on appliances(user_id);
create index idx_iot_readings_appliance_id on iot_readings(appliance_id);
create index idx_iot_readings_timestamp on iot_readings(timestamp desc);
create index idx_retailer_customers_retailer_id on retailer_customers(retailer_id);
create index idx_appointments_user_id on appointments(user_id);
create index idx_notifications_user_id on notifications(user_id);
create index idx_service_centres_pincode on service_centres(pincode);
```

---

### Migration 002 — Row Level Security Policies

```sql
-- Enable RLS on all tables
alter table profiles enable row level security;
alter table appliances enable row level security;
alter table bills enable row level security;
alter table appointments enable row level security;
alter table iot_readings enable row level security;
alter table reminders enable row level security;
alter table retailer_customers enable row level security;
alter table notifications enable row level security;
alter table service_centres enable row level security;

-- Profiles: users can only read/update their own profile
create policy "Users can view own profile"
  on profiles for select using (auth.uid() = id);
create policy "Users can update own profile"
  on profiles for update using (auth.uid() = id);
create policy "Users can insert own profile"
  on profiles for insert with check (auth.uid() = id);

-- Appliances: full CRUD for own appliances only
create policy "Users manage own appliances"
  on appliances for all using (auth.uid() = user_id);

-- Bills: full CRUD for own bills only
create policy "Users manage own bills"
  on bills for all using (auth.uid() = user_id);

-- Appointments: users see their own appointments
create policy "Users manage own appointments"
  on appointments for all using (auth.uid() = user_id);

-- IoT readings: users see readings for their appliances only
create policy "Users read own IoT data"
  on iot_readings for all using (auth.uid() = user_id);

-- Reminders: own only
create policy "Users manage own reminders"
  on reminders for all using (auth.uid() = user_id);

-- Notifications: own only
create policy "Users manage own notifications"
  on notifications for all using (auth.uid() = user_id);

-- Service centres: anyone can read, only owner/admin can write
create policy "Anyone can view service centres"
  on service_centres for select using (true);
create policy "Retailer manages own service centres"
  on service_centres for insert with check (auth.uid() = retailer_id);
create policy "Retailer updates own service centres"
  on service_centres for update using (auth.uid() = retailer_id);

-- Retailer customers: retailers see only their own customer data
create policy "Retailers manage own customer data"
  on retailer_customers for all using (auth.uid() = retailer_id);

-- Trigger: auto-create profile on auth.users insert
create or replace function handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, email, name, pincode)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'pincode', '600001')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();
```

---

### Migration 003 — Seed Service Centres

```sql
insert into service_centres (name, brand, brands, address, pincode, city, latitude, longitude, phone, rating, review_count, is_authorized) values
('Samsung Care Plus - Anna Nagar', 'Samsung', '{"Samsung"}', '15, 4th Avenue, Anna Nagar', '600040', 'Chennai', 13.0900, 80.2050, '044-26281234', 4.6, 312, true),
('LG Smart Service - Adyar', 'LG', '{"LG"}', '22, Gandhi Nagar, Adyar', '600020', 'Chennai', 13.0012, 80.2565, '044-24412345', 4.8, 421, true),
('Daikin Authorized Service - Velachery', 'Daikin', '{"Daikin","Mitsubishi"}', '8, 100 Feet Road, Velachery', '600042', 'Chennai', 12.9815, 80.2180, '044-22435678', 4.5, 265, true),
('Bosch Service Centre - T Nagar', 'Bosch', '{"Bosch","Siemens"}', '45, Usman Road, T. Nagar', '600014', 'Chennai', 13.0418, 80.2341, '044-28142345', 4.4, 198, true),
('Cool Fix Multi-Brand - T Nagar', null, '{"Samsung","LG","Voltas","Whirlpool"}', '12, Thyagaraya Road, T. Nagar', '600017', 'Chennai', 13.0569, 80.2425, '9876543210', 4.2, 189, false),
('ProTech Appliance Care - Mylapore', null, '{"Samsung","LG","Daikin","Bosch","IFB"}', '7, Luz Church Road, Mylapore', '600028', 'Chennai', 13.0368, 80.2676, '9944556677', 4.3, 245, false),
('Voltas Service - Guindy', 'Voltas', '{"Voltas","Carrier"}', '34, Mount Road, Guindy', '600032', 'Chennai', 13.0067, 80.2206, '044-22352345', 4.1, 156, true),
('IFB Authorized - Porur', 'IFB', '{"IFB"}', '23, Trunk Road, Porur', '600033', 'Chennai', 13.0359, 80.1573, '044-24751234', 4.7, 334, true),
('Whirlpool Service - Tambaram', 'Whirlpool', '{"Whirlpool"}', '56, GST Road, Tambaram', '600044', 'Chennai', 12.9249, 80.1000, '044-22262345', 4.0, 122, true),
('QuickFix Electronics - Nungambakkam', null, '{"Samsung","LG","Sony","Panasonic"}', '10, Khader Nawaz Khan Road, Nungambakkam', '600004', 'Chennai', 13.0569, 80.2425, '9988776655', 4.5, 289, false),
('Haier Service - Ambattur', 'Haier', '{"Haier"}', '78, Industrial Estate, Ambattur', '600078', 'Chennai', 13.1067, 80.1734, '044-26582345', 3.9, 88, true),
('HomeCare Services - Besant Nagar', null, '{"Daikin","Blue Star","Voltas","Hitachi"}', '5, Elliots Beach Road, Besant Nagar', '600029', 'Chennai', 13.0221, 80.2491, '9876512345', 4.6, 312, false),
('Hitachi Service - Egmore', 'Hitachi', '{"Hitachi"}', '33, Poonamallee High Road, Egmore', '600006', 'Chennai', 13.0524, 80.2498, '044-28192345', 4.3, 167, true),
('Blue Star Cooling - Ashok Nagar', 'Blue Star', '{"Blue Star","Carrier"}', '19, 10th Avenue, Ashok Nagar', '600061', 'Chennai', 13.0535, 80.2480, '044-24782345', 4.4, 201, true),
('Sony Service Centre - Royapuram', 'Sony', '{"Sony"}', '44, Mint Street, Royapuram', '600010', 'Chennai', 13.0732, 80.2609, '044-25452345', 4.2, 143, true);
```

---

### Migration 004 — pg_cron Scheduled Jobs

```sql
-- Daily reminder job at 9 AM IST (3:30 AM UTC)
select cron.schedule(
  'daily-reminders',
  '30 3 * * *',
  $$
    -- Mark warranties expiring in 30 days
    insert into reminders (appliance_id, user_id, type, scheduled_at)
    select a.id, a.user_id, 'WARRANTY_EXPIRY', now()
    from appliances a
    where a.warranty_expiry_date between current_date and current_date + interval '30 days'
    and not exists (
      select 1 from reminders r
      where r.appliance_id = a.id
      and r.type = 'WARRANTY_EXPIRY'
      and r.sent = false
    );

    -- Mark services overdue or due within 14 days
    insert into reminders (appliance_id, user_id, type, scheduled_at)
    select a.id, a.user_id, 'SERVICE_DUE', now()
    from appliances a
    where (
      a.last_service_date + (a.service_interval_months || ' months')::interval
    ) <= current_date + interval '14 days'
    and not exists (
      select 1 from reminders r
      where r.appliance_id = a.id
      and r.type = 'SERVICE_DUE'
      and r.sent = false
    );
  $$
);

-- IoT synthetic data refresh every 30 minutes
select cron.schedule(
  'iot-synthetic-refresh',
  '*/30 * * * *',
  $$
    -- Handled by Edge Function trigger; this just logs
    insert into notifications (user_id, title, body, type)
    select user_id, 'IoT Update', 'Device readings refreshed', 'IOT_REFRESH'
    from appliances
    where iot_connected = true
    limit 0; -- placeholder; actual logic in Edge Function
  $$
);
```

---

### Migration 005 — Realtime Setup

```sql
-- Enable Realtime on iot_readings and notifications tables
alter publication supabase_realtime add table iot_readings;
alter publication supabase_realtime add table notifications;
alter publication supabase_realtime add table appointments;
```

---

## EDGE FUNCTIONS

All Edge Functions live in `supabase/functions/`. Each is a Deno TypeScript module. Use the shared Supabase client pattern inside Edge Functions:

```typescript
// Shared pattern for all Edge Functions
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')! // service role for admin ops
)
```

Create `supabase/functions/_shared/cors.ts`:
```typescript
export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
```

---

### Edge Function 1: `scan-bill`

**Trigger**: `POST /functions/v1/scan-bill`
**Auth**: Required (JWT from Supabase Auth)

```typescript
// supabase/functions/scan-bill/index.ts
// 1. Accept multipart/form-data with image file
// 2. Upload image to Supabase Storage bucket 'bill-images'
//    - Path: `{user_id}/{timestamp}.{ext}`
// 3. Get public URL of uploaded image
// 4. If MOCK_OCR env var is 'true': return fixture after 1500ms delay
// 5. Else: call Google Vision API
//    - POST https://vision.googleapis.com/v1/images:annotate
//    - Feature: TEXT_DETECTION
//    - Parse response to extract fields using regex patterns:
//      - retailer: look for company name patterns
//      - billNo: match patterns like CRM-XXXX, INV-XXXX
//      - purchaseDate: match date patterns (DD/MM/YYYY, DD-MM-YYYY, etc.)
//      - product: look for product name after "Description:" or similar
//      - model: match model number patterns (alphanumeric 6-12 chars)
//      - amount: match ₹ or Rs followed by numbers
//      - warrantyPeriod: match "X Year/Years warranty"
//      - serialNo: match "S/N:" or "Serial:" patterns
// 6. Compute warrantyExpiry = purchaseDate + warrantyPeriod
// 7. Return { imageUrl, extractedData, confidence }

// OCR fixture (used when MOCK_OCR=true):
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
```

---

### Edge Function 2: `gmail-import`

**Trigger**: `POST /functions/v1/gmail-import`
**Auth**: Required

```typescript
// supabase/functions/gmail-import/index.ts
// 1. Get user's Google OAuth token from request body (obtained via Supabase Google OAuth)
// 2. If MOCK_GMAIL=true: return 3 mock parsed email results
// 3. Else: call Gmail API
//    - GET https://gmail.googleapis.com/gmail/v1/users/me/messages
//    - Query: 'subject:(invoice OR warranty OR purchase receipt) has:attachment'
//    - For each message: get message body, extract bill data same as OCR parser
// 4. Return array of parsed bill objects for user to confirm

// Gmail mock fixture:
const GMAIL_MOCK = [
  { retailer: 'Reliance Digital', product: 'LG 7kg Washing Machine', model: 'FHM1408BDL', purchaseDate: '2023-07-20', warrantyExpiry: '2025-07-20', confidence: 0.91, source: 'GMAIL_IMPORT' },
  { retailer: 'Vijay Sales', product: 'Daikin 1.5T Split AC', model: 'FTKF35TV', purchaseDate: '2021-05-01', warrantyExpiry: '2026-05-01', confidence: 0.88, source: 'GMAIL_IMPORT' },
  { retailer: 'Croma', product: 'Bosch 25L Microwave', model: 'BFL554MW0I', purchaseDate: '2023-01-10', warrantyExpiry: '2025-01-10', confidence: 0.94, source: 'GMAIL_IMPORT' },
]
```

---

### Edge Function 3: `generate-iot-reading`

**Trigger**: `POST /functions/v1/generate-iot-reading`
**Auth**: Required
**Body**: `{ applianceId: string }`

```typescript
// supabase/functions/generate-iot-reading/index.ts
// 1. Fetch appliance record from DB (category, purchase_date, last_service_date)
// 2. Generate synthetic reading using baselines below
// 3. Add ±8% random noise to each metric
// 4. Compute health score (formula below)
// 5. Compute risk score (formula below)
// 6. Insert into iot_readings table
// 7. Update appliances.health_score with new value
// 8. If fault detected: insert into notifications table
//    → This triggers Realtime on notifications channel
// 9. Return the new reading

// BASELINES by category:
const BASELINES = {
  REFRIGERATOR: { temperature: [3,8], compressorRpm: [2800,3200], powerDraw: [130,160], vibration: [0.1,0.5] },
  WASHING_MACHINE: { motorRpm: [1420,1450], vibration: [0.5,1.5], powerDraw: [500,600] },
  AIR_CONDITIONER: { compressorRpm: [2800,3200], vibration: [0.3,1.0], powerDraw: [1200,1600] },
  MICROWAVE: { magnetronHealth: [85,100], powerDraw: [850,950] },
}

// Fault detection rules:
// - REFRIGERATOR: temperature > 9 OR compressorRpm < 2400 → fault
// - WASHING_MACHINE: vibration > 2.5 → "Drum bearing wear detected"
// - AIR_CONDITIONER: compressorRpm < 2400 → "Compressor RPM below spec"
// - Any category: powerDraw > 1.4× baseline max → "High power consumption"

// HEALTH SCORE formula (start at 100):
// - Appliance age > 3 years: -10
// - Appliance age > 5 years: -20 (replaces above)
// - Service overdue by >30 days: -15
// - Each active fault: -12
// - Vibration > 2× normal max: -8
// - RPM below spec: -10
// - Minimum score: 5

// RISK SCORE formula (start at 10):
// - Age multiplier: +5 per year over 2 years
// - Each active fault: +15
// - Service overdue: +20
// - Vibration anomaly: +10
// - Maximum score: 95

// INSURANCE PREMIUM formula:
// Base premiums: { REFRIGERATOR: 800, WASHING_MACHINE: 600, AIR_CONDITIONER: 1200, MICROWAVE: 500 }
// Premium = basePremium × (1 + riskScore/100)
// Round to nearest ₹10
```

---

### Edge Function 4: `get-risk-score`

**Trigger**: `GET /functions/v1/get-risk-score?applianceId={id}`
**Auth**: Required

```typescript
// 1. Fetch latest iot_reading for the appliance
// 2. Fetch appliance details
// 3. Compute risk breakdown:
//    factors = [
//      { factor: 'Device age', value: X years, impact: 'low'|'medium'|'high' },
//      { factor: 'Vibration', value: Xg, impact },
//      { factor: 'Service regularity', value: 'Overdue'|'Up to date', impact },
//      { factor: 'Active faults', value: 'N faults'|'None', impact },
//      { factor: 'Power consumption', value: 'Normal'|'High', impact },
//    ]
// 4. Return { riskScore, riskLabel, insurancePremium, factors, latestReading }
```

---

### Edge Function 5: `book-appointment`

**Trigger**: `POST /functions/v1/book-appointment`
**Auth**: Required
**Body**: `{ applianceId, serviceCentreId, scheduledAt, slotTime, notes? }`

```typescript
// 1. Verify user owns the appliance
// 2. Check slot is not already booked (query appointments for same serviceCentreId + scheduledAt + slotTime)
// 3. Insert into appointments table
// 4. Insert notification: "Appointment booked at {serviceCentre.name}"
// 5. Insert reminder: SERVICE_DUE type scheduled for appointment date
// 6. Return created appointment
```

---

### Edge Function 6: `send-reminder`

**Trigger**: Called by pg_cron job or manually
**Auth**: Service role only

```typescript
// 1. Query all unsent reminders where scheduled_at <= now()
// 2. For each reminder:
//    a. Fetch user (email, phone) and appliance (name)
//    b. If MOCK_EMAIL=true: console.log the email content
//    c. Else: send via Resend API (https://api.resend.com/emails)
//       - Email template varies by reminder type
//    d. Mark reminder.sent = true
//    e. Insert notification record for in-app display
// 3. Return { processed: N }

// Email templates:
// SERVICE_DUE: "Your {appliance.name} is due for servicing. Book a service centre now."
// WARRANTY_EXPIRY: "Your {appliance.name} warranty expires in {days} days. Consider extended warranty."
// IOT_FAULT_DETECTED: "Fault detected on your {appliance.name}: {faultDescription}. Immediate service recommended."
```

---

### Edge Function 7: `retailer-export`

**Trigger**: `GET /functions/v1/retailer-export`
**Auth**: Required (RETAILER role only)

```typescript
// 1. Verify user has role = 'RETAILER'
// 2. Fetch all retailer_customers for this retailer (no limit)
// 3. Convert to CSV string using manual serialization:
//    headers: Name, Phone, Pincode, Appliance, Model, Brand, Purchase Date, Warranty Expiry, Status
// 4. Return with headers:
//    Content-Type: text/csv
//    Content-Disposition: attachment; filename="customers-{date}.csv"
```

---

## SUPABASE STORAGE

Create a bucket named `bill-images` with these settings:

```typescript
// Run once during setup
const { data } = await supabase.storage.createBucket('bill-images', {
  public: false,           // private bucket — use signed URLs
  fileSizeLimit: 10485760, // 10MB max
  allowedMimeTypes: ['image/jpeg', 'image/png', 'application/pdf'],
})

// To upload a bill image (in the scan-bill Edge Function):
const { data: upload } = await supabase.storage
  .from('bill-images')
  .upload(`${userId}/${Date.now()}.jpg`, fileBuffer, {
    contentType: 'image/jpeg',
    upsert: false,
  })

// To get a signed URL for display (1 hour expiry):
const { data: signedUrl } = await supabase.storage
  .from('bill-images')
  .createSignedUrl(upload.path, 3600)
```

---

## REALTIME — LIVE IoT UPDATES

This is the key investor-wow feature. IoT readings stream live into the UI without page refresh.

### Hook: `src/hooks/useIoTRealtime.ts`

```typescript
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { IotReading } from '../types/database.types'

export function useIoTRealtime(applianceId: string) {
  const [latestReading, setLatestReading] = useState<IotReading | null>(null)
  const [isLive, setIsLive] = useState(false)

  useEffect(() => {
    // Subscribe to new rows on iot_readings for this appliance
    const channel = supabase
      .channel(`iot-${applianceId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'iot_readings',
          filter: `appliance_id=eq.${applianceId}`,
        },
        (payload) => {
          setLatestReading(payload.new as IotReading)
          setIsLive(true)
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [applianceId])

  return { latestReading, isLive }
}
```

### Usage in IoT Health page:
```typescript
// Show a live "LIVE" badge that pulses when a new reading arrives
const { latestReading, isLive } = useIoTRealtime(selectedAppliance.id)

// "Simulate IoT reading" button calls the Edge Function:
const simulateReading = async () => {
  await supabase.functions.invoke('generate-iot-reading', {
    body: { applianceId: selectedAppliance.id }
  })
  // The Realtime subscription above will automatically receive the new row
  // and update the UI — no manual refetch needed
}
```

---

## SUPABASE AUTH FLOW

### Register (Consumer)
```typescript
// 1. Call supabase.auth.signUp with email, password, and metadata
const { data, error } = await supabase.auth.signUp({
  email,
  password,
  options: {
    data: { name, pincode, role: 'CONSUMER' }
  }
})
// 2. The handle_new_user() trigger automatically creates the profile row
// 3. Redirect to dashboard
```

### Register (Retailer)
```typescript
// Same as above but with role: 'RETAILER' and extra metadata
// After signup, also insert retailer-specific profile data into profiles table
await supabase.from('profiles').update({
  role: 'RETAILER',
  // any extra retailer fields
}).eq('id', data.user.id)
```

### Login
```typescript
const { data, error } = await supabase.auth.signInWithPassword({ email, password })
// Session is persisted automatically via localStorage
```

### Google OAuth (for Gmail import)
```typescript
// Request Gmail scope in addition to default
const { data, error } = await supabase.auth.signInWithOAuth({
  provider: 'google',
  options: {
    scopes: 'email profile https://www.googleapis.com/auth/gmail.readonly',
    redirectTo: `${window.location.origin}/auth/callback`,
  }
})
// After OAuth, user's Google access token is available via:
const session = await supabase.auth.getSession()
const googleToken = session.data.session?.provider_token
// Pass this token to gmail-import Edge Function
```

### Auth State in Zustand store (`src/stores/authStore.ts`)
```typescript
import { create } from 'zustand'
import { supabase } from '../lib/supabase'

interface AuthStore {
  user: User | null
  profile: Profile | null
  loading: boolean
  initialize: () => void
  signOut: () => void
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  profile: null,
  loading: true,
  initialize: async () => {
    const { data: { session } } = await supabase.auth.getSession()
    if (session?.user) {
      const { data: profile } = await supabase
        .from('profiles').select('*').eq('id', session.user.id).single()
      set({ user: session.user, profile, loading: false })
    } else {
      set({ loading: false })
    }
    // Listen for auth changes
    supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        const { data: profile } = await supabase
          .from('profiles').select('*').eq('id', session.user.id).single()
        set({ user: session.user, profile })
      } else {
        set({ user: null, profile: null })
      }
    })
  },
  signOut: async () => {
    await supabase.auth.signOut()
    set({ user: null, profile: null })
  },
}))
```

---

## DATA FETCHING PATTERNS

Use Supabase client directly — no Axios, no React Query. Use Zustand for caching.

### Appliances hook (`src/hooks/useAppliances.ts`)
```typescript
export function useAppliances() {
  const [appliances, setAppliances] = useState<Appliance[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetch = async () => {
      const { data } = await supabase
        .from('appliances')
        .select('*')
        .order('created_at', { ascending: false })
      setAppliances(data ?? [])
      setLoading(false)
    }
    fetch()
  }, [])

  const addAppliance = async (appliance: Partial<Appliance>) => {
    const { data } = await supabase.from('appliances').insert(appliance).select().single()
    setAppliances(prev => [data!, ...prev])
    return data
  }

  return { appliances, loading, addAppliance }
}
```

### Service centres with proximity (`src/hooks/useServiceCentres.ts`)
```typescript
export function useServiceCentres(userPincode: string, brandFilter?: string) {
  const [centres, setCentres] = useState<ServiceCentreWithDistance[]>([])

  useEffect(() => {
    const fetch = async () => {
      let query = supabase.from('service_centres').select('*').eq('is_active', true)
      if (brandFilter) {
        query = query.contains('brands', [brandFilter])
      }
      const { data } = await query
      // Compute distance client-side using haversine
      const userCoords = PINCODE_COORDS[userPincode]
      const withDistance = (data ?? []).map(sc => ({
        ...sc,
        distanceKm: haversineDistance(userCoords.lat, userCoords.lng, sc.latitude, sc.longitude)
      })).sort((a, b) => a.distanceKm - b.distanceKm)
      setCentres(withDistance)
    }
    fetch()
  }, [userPincode, brandFilter])

  return { centres }
}
```

### Calling Edge Functions from frontend
```typescript
// Always use supabase.functions.invoke — handles auth headers automatically
const { data, error } = await supabase.functions.invoke('scan-bill', {
  body: formData, // FormData with image file
})

const { data, error } = await supabase.functions.invoke('generate-iot-reading', {
  body: { applianceId },
})
```

---

## SEED SCRIPT

`supabase/seed/seed.ts` — run with `npx ts-node supabase/seed/seed.ts`

```typescript
// 1. Create 1 retailer user (croma@renotify.in / password123)
//    and 5 consumer users (priya@renotify.in etc. / password123)
//    Use supabase.auth.admin.createUser() with the service role key

// 2. Create 4 appliances for the main consumer user:
const SEED_APPLIANCES = [
  { name: 'Samsung Refrigerator', brand: 'Samsung', model: 'RT28T3122S8', category: 'REFRIGERATOR',
    purchaseDate: '2022-03-15', warrantyYears: 2, warrantyExpiryDate: '2024-03-15',
    lastServiceDate: '2023-03-10', serviceIntervalMonths: 12, iotConnected: true,
    iotPlatform: 'SAMSUNG_SMARTTHINGS', healthScore: 62 },
  { name: 'LG Washing Machine', brand: 'LG', model: 'FHM1408BDL', category: 'WASHING_MACHINE',
    purchaseDate: '2023-07-20', warrantyYears: 2, warrantyExpiryDate: '2025-07-20',
    lastServiceDate: '2024-01-15', serviceIntervalMonths: 6, iotConnected: true,
    iotPlatform: 'LG_THINQ', healthScore: 88 },
  { name: 'Daikin Split AC', brand: 'Daikin', model: 'FTKF35TV', category: 'AIR_CONDITIONER',
    purchaseDate: '2021-05-01', warrantyYears: 5, warrantyExpiryDate: '2026-05-01',
    lastServiceDate: '2024-12-01', serviceIntervalMonths: 6, iotConnected: false, healthScore: 45 },
  { name: 'Bosch Microwave', brand: 'Bosch', model: 'BFL554MW0I', category: 'MICROWAVE',
    purchaseDate: '2023-01-10', warrantyYears: 2, warrantyExpiryDate: '2025-01-10',
    lastServiceDate: '2023-07-10', serviceIntervalMonths: 12, iotConnected: true,
    iotPlatform: 'BOSCH_HOME_CONNECT', healthScore: 91 },
]

// 3. Generate 30 days of synthetic IoT readings for each iot_connected appliance
//    One reading per hour = 720 readings per appliance
//    Use the health score formulas to compute values
//    Add slight random drift per day (appliances degrade slowly)

// 4. Insert 40,000 retailer_customers using batches of 500:
const FIRST_NAMES = ['Priya','Arjun','Meena','Karthik','Divya','Ravi','Anita','Suresh',
  'Lakshmi','Vijay','Deepa','Raj','Uma','Sanjay','Kavitha','Murugan','Sunita','Prakash',
  'Geetha','Arun','Bhavani','Ramesh','Nithya','Senthil','Suganya','Bala','Revathi',
  'Dinesh','Malathi','Ganesh','Padma','Karthi','Selvi','Praveen','Vasantha','Ashwin',
  'Kamala','Naveen','Saranya','Vignesh','Rekha','Manoj','Pooja','Shankar','Rani',
  'Harish','Mythili','Naresh','Sumathi','Kishore']
const LAST_NAMES = ['Kumar','Rajan','Iyer','Krishnan','Murugan','Subramanian','Pillai',
  'Narayanan','Shanmugam','Venkatesh','Patel','Reddy','Nair','Menon','Sharma']
const BRANDS = ['Samsung','LG','Daikin','Bosch','Whirlpool','Voltas','IFB','Haier','Sony','Panasonic']
const MODELS = ['RT28T','FHM1408','FTKF35','BFL554','WM605','IW601','HAR18','QLED55','VT32']
const PINCODES = ['600001','600004','600006','600014','600017','600018','600020','600024',
  '600028','600029','600032','600033','600035','600040','600042','600044','600061','600078']
const APPLIANCE_NAMES = ['Refrigerator','Washing Machine','Split AC','Microwave','Television',
  'Dishwasher','Air Purifier','Water Heater']

// Generate each row:
// - Random name = firstName + lastName
// - Random phone = '9' + 9 random digits
// - Random pincode from PINCODES array
// - Random brand + appliance combination
// - purchaseDate = random date in past 5 years
// - warrantyExpiry = purchaseDate + random(1,3) years
// - warrantyStatus = computed: 'ACTIVE' if future, 'EXPIRING_SOON' if <30 days, 'EXPIRED' if past
// Insert in batches of 500 using supabase.from('retailer_customers').insert(batch)
```

---

## PROXIMITY UTILITY

`src/utils/proximity.ts`:

```typescript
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
```

---

## ENVIRONMENT VARIABLES

`.env.local` (frontend):
```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

Supabase Edge Function secrets (set via `supabase secrets set`):
```env
GOOGLE_CLOUD_API_KEY=your_vision_api_key
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
RESEND_API_KEY=your_resend_key
MOCK_OCR=true
MOCK_GMAIL=true
MOCK_EMAIL=true
MOCK_IOT=true
```

---

## UI DESIGN TOKENS

```typescript
// tailwind.config.ts
colors: {
  bg: {
    primary: '#0a0f1e',
    secondary: '#111827',
    tertiary: '#1a2235',
    card: '#1f2d45',
  },
  border: { DEFAULT: '#2a3a55', strong: '#3a4f70' },
  brand: {
    blue: '#4f8ef7',
    teal: '#2dd4bf',
    amber: '#f59e0b',
    purple: '#a78bfa',
  }
}
fontFamily: {
  display: ['Syne', 'sans-serif'],
  body: ['DM Sans', 'sans-serif'],
}
```

Health score colour rule (use consistently everywhere):
- Score ≥ 75 → green (`#22c55e`)
- Score 50–74 → amber (`#f59e0b`)
- Score < 50 → red (`#ef4444`)

---

## GETTING STARTED

Generate a `README.md` with these exact commands:

```bash
# Prerequisites: Node 20+, Supabase CLI, Supabase account

# 1. Install dependencies
npm install

# 2. Link to your Supabase project
supabase login
supabase link --project-ref your-project-ref

# 3. Set environment variables
cp .env.local.example .env.local
# Fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY from Supabase dashboard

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
npx ts-node supabase/seed/seed.ts

# 8. Start frontend dev server
npm run dev

# App runs at: http://localhost:5173

# Default accounts after seeding:
# Consumer:  priya@renotify.in  / password123
# Retailer:  croma@renotify.in  / password123

# To test Realtime IoT:
# Go to IoT Health page → click "Simulate reading"
# Watch the sensor values update live without page refresh
```

---

## SUGGESTED BUILD ORDER

1. Supabase project setup + migrations 001–005
2. Auth pages (Login, Register) + authStore
3. Seed script (get data in before building UI)
4. App shell + routing + protected routes
5. Dashboard page (reads from appliances table)
6. `scan-bill` Edge Function + Bill Scanner page
7. `gmail-import` Edge Function + Gmail flow
8. Service centres page + proximity logic + Leaflet map
9. `book-appointment` Edge Function + appointment flow
10. Retailer dashboard page + `retailer-export` Edge Function
11. Calendar page (react-big-calendar + appointments + reminders)
12. `generate-iot-reading` Edge Function + `get-risk-score` Edge Function
13. IoT Health page + `useIoTRealtime` hook (Realtime integration)
14. `send-reminder` Edge Function + notifications panel
15. Storage integration (bill image upload + signed URLs)
16. Polish: loading skeletons, error states, empty states, mobile responsiveness

---

*End of prompt. Build the complete application as specified. Do not summarize or skip any section. Generate all files.*
-- Enable required extensions
create extension if not exists "pgcrypto";
create extension if not exists "uuid-ossp";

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
  id uuid default gen_random_uuid() primary key,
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
  id uuid default gen_random_uuid() primary key,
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
  id uuid default gen_random_uuid() primary key,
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
  id uuid default gen_random_uuid() primary key,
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
  id uuid default gen_random_uuid() primary key,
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
  id uuid default gen_random_uuid() primary key,
  appliance_id uuid references appliances(id) on delete cascade not null,
  user_id uuid references profiles(id) on delete cascade not null,
  type reminder_type not null,
  scheduled_at timestamptz not null,
  sent boolean default false,
  channel text default 'EMAIL',
  created_at timestamptz default now()
);

-- Retailer customers
create table retailer_customers (
  id uuid default gen_random_uuid() primary key,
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
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  title text not null,
  body text not null,
  type text not null,
  read boolean default false,
  created_at timestamptz default now()
);

-- Indexes
create index idx_appliances_user_id on appliances(user_id);
create index idx_iot_readings_appliance_id on iot_readings(appliance_id);
create index idx_iot_readings_timestamp on iot_readings(timestamp desc);
create index idx_retailer_customers_retailer_id on retailer_customers(retailer_id);
create index idx_appointments_user_id on appointments(user_id);
create index idx_notifications_user_id on notifications(user_id);
create index idx_service_centres_pincode on service_centres(pincode);

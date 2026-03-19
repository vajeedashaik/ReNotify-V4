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

-- Profiles
create policy "Users can view own profile" on profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on profiles for update using (auth.uid() = id);
create policy "Users can insert own profile" on profiles for insert with check (auth.uid() = id);

-- Appliances
create policy "Users manage own appliances" on appliances for all using (auth.uid() = user_id);

-- Bills
create policy "Users manage own bills" on bills for all using (auth.uid() = user_id);

-- Appointments
create policy "Users manage own appointments" on appointments for all using (auth.uid() = user_id);

-- IoT readings
create policy "Users read own IoT data" on iot_readings for all using (auth.uid() = user_id);

-- Reminders
create policy "Users manage own reminders" on reminders for all using (auth.uid() = user_id);

-- Notifications
create policy "Users manage own notifications" on notifications for all using (auth.uid() = user_id);

-- Service centres
create policy "Anyone can view service centres" on service_centres for select using (true);
create policy "Retailer manages own service centres" on service_centres for insert with check (auth.uid() = retailer_id);
create policy "Retailer updates own service centres" on service_centres for update using (auth.uid() = retailer_id);

-- Retailer customers
create policy "Retailers manage own customer data" on retailer_customers for all using (auth.uid() = retailer_id);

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

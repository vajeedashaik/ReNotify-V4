-- Enable pg_cron (needed for cron.schedule)
create extension if not exists pg_cron;

-- Daily reminder job at 9 AM IST (3:30 AM UTC)
select cron.schedule(
  'daily-reminders',
  '30 3 * * *',
  $$
    insert into reminders (appliance_id, user_id, type, scheduled_at)
    select a.id, a.user_id, 'WARRANTY_EXPIRY', now()
    from appliances a
    where a.warranty_expiry_date between current_date and current_date + interval '30 days'
    and not exists (
      select 1 from reminders r
      where r.appliance_id = a.id and r.type = 'WARRANTY_EXPIRY' and r.sent = false
    );

    insert into reminders (appliance_id, user_id, type, scheduled_at)
    select a.id, a.user_id, 'SERVICE_DUE', now()
    from appliances a
    where (
      a.last_service_date + (a.service_interval_months || ' months')::interval
    ) <= current_date + interval '14 days'
    and not exists (
      select 1 from reminders r
      where r.appliance_id = a.id and r.type = 'SERVICE_DUE' and r.sent = false
    );
  $$
);

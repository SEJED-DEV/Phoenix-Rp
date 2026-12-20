-- Ensure service role can write/read audit logs (required when using service key via PostgREST)
grant select, insert on public.audit_logs to service_role;
grant select, insert, update, delete on public.push_subscriptions to service_role;
grant usage, select on all sequences in schema public to service_role;
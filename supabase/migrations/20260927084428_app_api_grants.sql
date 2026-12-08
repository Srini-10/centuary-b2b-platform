-- The private app schema is reachable only through app_api; Supabase's API roles get nothing.
revoke all on schema app from public, anon, authenticated, service_role;
grant usage on schema app to app_api;
grant select, insert, update, delete on all tables in schema app to app_api;
grant usage, select, update on all sequences in schema app to app_api;
alter default privileges in schema app grant select, insert, update, delete on tables to app_api;
alter default privileges in schema app grant usage, select, update on sequences to app_api;

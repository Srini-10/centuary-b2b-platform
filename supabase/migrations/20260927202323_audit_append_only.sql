-- Audit rows are history: the API may only add them, and nobody may rewrite or remove them.
revoke update, delete, truncate on app.audit_log from app_api;

create function app.audit_log_append_only() returns trigger language plpgsql as $$
begin
  raise exception 'audit_log is append-only';
end;
$$;

create trigger audit_log_append_only before update or delete on app.audit_log
  for each row execute function app.audit_log_append_only();

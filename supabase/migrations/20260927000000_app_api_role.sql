-- The API signs in as a per-environment login role that is a member of app_api (see README).
do $$
begin
  create role app_api nologin;
exception
  when duplicate_object then null;
end
$$;

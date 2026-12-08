-- Local-only API login; staging and production create their own member of app_api (see README).
do $$
begin
  create role app_api_local login password 'app_api_local' in role app_api;
exception
  when duplicate_object then null;
end
$$;

-- The office-wide settings live in one row that always exists.
insert into app.settings (id) values (1) on conflict (id) do nothing;

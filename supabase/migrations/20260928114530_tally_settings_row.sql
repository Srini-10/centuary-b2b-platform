-- The connector's settings live in one row that always exists.
insert into app.tally_settings (id) values (1) on conflict (id) do nothing;

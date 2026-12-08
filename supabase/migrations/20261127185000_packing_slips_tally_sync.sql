-- Add Tally Delivery Note link columns to app.packing_slips for two-way packing slip <-> Delivery Note sync
alter table app.packing_slips
  add column if not exists source text not null default 'app',
  add column if not exists tally_dn_guid text,
  add column if not exists tally_dn_number text,
  add column if not exists tally_dn_master_id integer,
  add column if not exists tally_dn_alter_id integer,
  add column if not exists tally_dn_synced_at timestamp with time zone;

create unique index if not exists packing_slips_tally_dn_guid_key
  on app.packing_slips (tally_dn_guid)
  where tally_dn_guid is not null;

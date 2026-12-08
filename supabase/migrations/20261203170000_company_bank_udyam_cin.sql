-- Store Tally-fetched company Bank details, UDYAM, and CIN on app.companies for invoice/proforma letterheads.
alter table app.companies
  add column if not exists udyam text not null default '',
  add column if not exists cin text not null default '',
  add column if not exists bank jsonb;

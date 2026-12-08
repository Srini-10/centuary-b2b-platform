-- Every row of the single-company data belongs to the default company, built from the prototype's seller and the connector's settings.
insert into app.companies (id, tally_name, enabled, is_default, name, office, addr, gstin, phone, mobile, off_mobile, email, jurisdiction, cursors, last_sync_at)
select '00000000-0000-4000-8000-000000000001', coalesce(nullif(t.company, ''), 'Centuary Processing Mills'), true, true,
  'CENTUARY PROCESSIING MILL (INDIA) PVT. LTD.', 'Regd. Office "CENTUARY BHAVAN"', '19, Thirunagar Colony, 4th Street, Erode – 638 003 (TN)', '33AACCC6966G1ZM',
  '0424 - 2211943, 2211963', '94433 63369, 98940 11196', '86678 88296', 'centuaryprocessingmills@gmail.com', 'Subject to Erode Jurisdiction', t.cursors, t.last_sync_at
from app.tally_settings t where t.id = 1
on conflict (id) do nothing;
update app.categories set company_id = '00000000-0000-4000-8000-000000000001' where company_id is null;
update app.products set company_id = '00000000-0000-4000-8000-000000000001' where company_id is null;
update app.proforma_offers set company_id = '00000000-0000-4000-8000-000000000001' where company_id is null;
update app.settings set company_id = '00000000-0000-4000-8000-000000000001' where company_id is null;
update app.orders set company_id = '00000000-0000-4000-8000-000000000001' where company_id is null;
update app.cart_items set company_id = '00000000-0000-4000-8000-000000000001' where company_id is null;
update app.invoices set company_id = '00000000-0000-4000-8000-000000000001' where company_id is null;
update app.sample_requests set company_id = '00000000-0000-4000-8000-000000000001' where company_id is null;
update app.pricelist_requests set company_id = '00000000-0000-4000-8000-000000000001' where company_id is null;
update app.tally_runs set company_id = '00000000-0000-4000-8000-000000000001' where company_id is null;
update app.tally_errors set company_id = '00000000-0000-4000-8000-000000000001' where company_id is null;
update app.tally_commands set company_id = '00000000-0000-4000-8000-000000000001' where company_id is null;
-- Each customer keeps its agent as its standing in the default company; every agent works for it.
insert into app.customer_companies (customer_id, company_id, agent_id, tally_ledger_name)
select id, '00000000-0000-4000-8000-000000000001', agent_id, business from app.customers on conflict do nothing;
insert into app.agent_companies (agent_id, company_id) select id, '00000000-0000-4000-8000-000000000001' from app.agents on conflict do nothing;
-- The settings row is keyed by company from here on; the generated migration adds the new key and drops the old id column.
alter table app.settings drop constraint settings_pkey;

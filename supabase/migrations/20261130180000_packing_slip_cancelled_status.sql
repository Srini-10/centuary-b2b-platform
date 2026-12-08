alter type app.slip_status add value if not exists 'Cancelled';
alter table app.packing_slips add column if not exists cancel_reason text not null default '';

-- Close open invoices whose parent order is already Closed, Cancelled, or Rejected so Finance outstanding & queues match Order status.
update app.invoices i
set
  pay_status = 'Closed',
  verified_at = case when o.status = 'Closed' then coalesce(i.verified_at, now()) else i.verified_at end,
  version = i.version + 1
from app.orders o
where i.order_id = o.id
  and o.status in ('Closed', 'Cancelled', 'Rejected')
  and i.pay_status <> 'Closed';

// Port of @cz/domain enums.ts flows; the parity test checks them against the prototype.
const orderFlow = ['Pending Approval', 'Approved', 'Packed', 'Invoice Generated', 'Dispatched', 'Closed'];
const proformaFlow = [
  'Pending Approval',
  'Approved',
  'Packed',
  'Proforma Invoice',
  'Payment Confirmed',
  'Invoice Generated',
  'Dispatched',
  'Closed',
];
const orderBranches = ['Rejected', 'On Hold', 'Cancelled'];
const payStatuses = ['Pending Payment', 'Partially Paid', 'Fully Paid', 'Verified', 'Closed'];
const sampleStatuses = ['Requested', 'Approved', 'Dispatched', 'Closed', 'Rejected'];
const pricelistStatuses = ['Requested', 'Sent', 'Closed', 'Rejected'];

List<String> flowFor(String payMode) => payMode == 'Proforma' ? proformaFlow : orderFlow;

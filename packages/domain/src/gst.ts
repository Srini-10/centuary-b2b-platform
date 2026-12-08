// GST state codes: a GSTIN's first two digits name the party's state, spelt as TallyPrime lists it.
export const GST_STATES: Readonly<Record<string, string>> = {
  '01': 'Jammu & Kashmir',
  '02': 'Himachal Pradesh',
  '03': 'Punjab',
  '04': 'Chandigarh',
  '05': 'Uttarakhand',
  '06': 'Haryana',
  '07': 'Delhi',
  '08': 'Rajasthan',
  '09': 'Uttar Pradesh',
  '10': 'Bihar',
  '11': 'Sikkim',
  '12': 'Arunachal Pradesh',
  '13': 'Nagaland',
  '14': 'Manipur',
  '15': 'Mizoram',
  '16': 'Tripura',
  '17': 'Meghalaya',
  '18': 'Assam',
  '19': 'West Bengal',
  '20': 'Jharkhand',
  '21': 'Odisha',
  '22': 'Chhattisgarh',
  '23': 'Madhya Pradesh',
  '24': 'Gujarat',
  '25': 'Dadra & Nagar Haveli and Daman & Diu',
  '26': 'Dadra & Nagar Haveli and Daman & Diu',
  '27': 'Maharashtra',
  '28': 'Andhra Pradesh',
  '29': 'Karnataka',
  '30': 'Goa',
  '31': 'Lakshadweep',
  '32': 'Kerala',
  '33': 'Tamil Nadu',
  '34': 'Puducherry',
  '35': 'Andaman & Nicobar Islands',
  '36': 'Telangana',
  '37': 'Andhra Pradesh',
  '38': 'Ladakh',
  '97': 'Other Territory',
};

export function gstStateCode(gstin: string) {
  const code = gstin.trim().slice(0, 2);
  return GST_STATES[code] ? code : null;
}

export function stateNameFor(gstin: string) {
  const code = gstStateCode(gstin);
  return code ? GST_STATES[code]! : '';
}

export function isInterStateSupply(
  sellerGstin: string | undefined | null,
  customerGstNo: string | undefined | null,
  customerAddressOrCity?: string | undefined | null,
  _deliveryPlace?: string | undefined | null,
  partyState?: string | undefined | null,
  sellerState?: string | undefined | null,
): boolean {
  const sellerCode = (sellerGstin ? gstStateCode(sellerGstin) : null) || '33';
  const resolvedSellerState = (sellerState || stateNameFor(sellerGstin ?? '') || GST_STATES[sellerCode] || 'Tamil Nadu')
    .trim()
    .toLowerCase();
  // 1. Party ledger State from Tally is the primary source of truth (never overridden by deliveryPlace).
  const cleanPartyState = (partyState ?? '').trim().toLowerCase();
  if (cleanPartyState) {
    return cleanPartyState !== resolvedSellerState;
  }
  // 2. Party GSTIN state code is authoritative when ledger State wasn't passed.
  if (customerGstNo) {
    const custCode = gstStateCode(customerGstNo);
    if (custCode) return custCode !== sellerCode;
  }
  // 3. Last-resort fallback: party address/city only (never deliveryPlace).
  const text = (customerAddressOrCity || '').toLowerCase();
  for (const [code, state] of Object.entries(GST_STATES)) {
    if (code === sellerCode) continue;
    if (text.includes(state.toLowerCase())) return true;
  }
  const outOfStateKeywords = [
    'bengaluru',
    'bangalore',
    'mysuru',
    'mysore',
    'karnataka',
    'kerala',
    'kochi',
    'cochin',
    'calicut',
    'trivandrum',
    'thiruvananthapuram',
    'hyderabad',
    'telangana',
    'mumbai',
    'pune',
    'maharashtra',
    'delhi',
    'andhra',
  ];
  return outOfStateKeywords.some((k) => text.includes(k));
}

const CITY_STATE_RULES: readonly [readonly string[], string][] = [
  [['bangalore', 'bengaluru', 'mysore', 'mysuru'], 'Karnataka'],
  [['kochi', 'cochin', 'calicut', 'trivandrum'], 'Kerala'],
  [['hyderabad', 'secunderabad'], 'Telangana'],
  [['mumbai', 'pune', 'nagpur'], 'Maharashtra'],
  [['delhi'], 'Delhi'],
];

function stateFromText(raw: string | undefined | null, includeTamilNaduCities: boolean): string | null {
  const text = (raw || '').toLowerCase();
  if (!text) return null;
  for (const state of Object.values(GST_STATES)) {
    if (text.includes(state.toLowerCase())) return state;
  }
  for (const [cities, state] of CITY_STATE_RULES) {
    if (cities.some((c) => text.includes(c))) return state;
  }
  if (
    includeTamilNaduCities &&
    ['chennai', 'tirupur', 'erode', 'coimbatore', 'salem', 'madurai'].some((c) => text.includes(c))
  ) {
    return 'Tamil Nadu';
  }
  return null;
}

export function destinationState(
  gstin: string | undefined | null,
  _deliveryPlace?: string | undefined | null,
  address?: string | undefined | null,
  fallback = 'Tamil Nadu',
  partyState?: string | undefined | null,
): string {
  const cleanPartyState = (partyState ?? '').trim();
  if (cleanPartyState) return cleanPartyState;
  if (gstin) {
    const fromGst = stateNameFor(gstin);
    if (fromGst) return fromGst;
  }
  return stateFromText(address, false) ?? fallback;
}

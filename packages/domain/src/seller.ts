export const SELLER = {
  name: 'CENTUARY PROCESSIING MILL (INDIA) PVT. LTD.',
  office: 'Regd. Office "CENTUARY BHAVAN"',
  addr: '19, Thirunagar Colony, 4th Street, Erode – 638 003 (TN)',
  gstin: '33AACCC6966G1ZM',
  phone: '0424 - 2211943, 2211963',
  mobile: '94433 63369, 98940 11196',
  offMobile: '86678 88296',
  email: 'centuaryprocessingmills@gmail.com',
  jurisdiction: 'Subject to Erode Jurisdiction',
} as const;

export interface SellerBank {
  name: string;
  account: string;
  branchIfsc: string;
}

// A company's letterhead as printed on its documents; the default company carries the prototype's SELLER.
export type Seller = { [K in keyof typeof SELLER]: string } & {
  cin?: string;
  udyam?: string;
  bank?: SellerBank;
};

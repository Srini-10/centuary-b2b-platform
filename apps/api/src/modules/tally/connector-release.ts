// The connector this platform runs with, as the admin app serves it. A connector older than this one fetches it on its next
// check-in, checks it against the checksum and restarts on it, so a fix reaches every PC without anyone there. Kept in step
// with apps/admin/public/centuary-tally-connector.cjs by connector-release.test.ts.
export const CONNECTOR_RELEASE = {
  version: '1.2.73',
  sha256: '522bb6413c11acd932cb230dbf75f15aac901e668a128c353d1dd408a7d203ce',
  url: process.env.CONNECTOR_DOWNLOAD_URL ?? 'https://centuary-admin.vercel.app/centuary-tally-connector.cjs',
};

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CONNECTOR_RELEASE } from './connector-release.js';

const root = new URL('../../../../../', import.meta.url);

describe('The connector release the platform hands out', () => {
  it('is the build the admin app serves, so a PC never fetches one that fails its checksum', () => {
    const bundle = readFileSync(new URL('apps/admin/public/centuary-tally-connector.cjs', root));
    expect(createHash('sha256').update(bundle).digest('hex')).toBe(CONNECTOR_RELEASE.sha256);
  });

  it('carries the version the connector reports, so an updated PC stops updating', () => {
    const pkg = JSON.parse(readFileSync(new URL('apps/tally-connector/package.json', root), 'utf8')) as { version: string };
    expect(CONNECTOR_RELEASE.version).toBe(pkg.version);
  });
});

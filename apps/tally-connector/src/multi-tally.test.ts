import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { candidateTallyUrls, discoverTallyCompanies, tallyUrlForCompany } from './multi-tally.ts';

describe('Multi-window TallyPrime discovery', () => {
  it('scans ports 9000-9010 and preserves explicit tallyUrls and platform URL without duplicates', () => {
    const urls = candidateTallyUrls(
      { tallyUrl: 'http://localhost:9000/', tallyUrls: ['http://localhost:9002', 'http://192.168.1.50:9000/'] },
      'http://localhost:9000',
    );
    assert.equal(urls[0], 'http://localhost:9000');
    assert.ok(urls.includes('http://localhost:9001'));
    assert.ok(urls.includes('http://localhost:9002'));
    assert.ok(urls.includes('http://localhost:9010'));
    assert.ok(urls.includes('http://192.168.1.50:9000'));
    assert.equal(new Set(urls).size, urls.length);
  });

  it('discovers companies across multiple open TallyPrime ports and routes each company to its port', async () => {
    const byPort: Record<string, string[]> = {
      'http://localhost:9000': ['Centuary Processiing Mill (India) Pvt. Ltd. - (from 1-Apr-24)'],
      'http://localhost:9001': ['Century Clothing Demo'],
    };
    const discovery = await discoverTallyCompanies({ tallyUrl: 'http://localhost:9000' }, undefined, (url) => ({
      async reachable() {
        return url in byPort;
      },
      async companiesDetailed() {
        return (byPort[url] ?? []).map((name) => ({
          name,
          guid: `${url}-${name}`,
          formalName: name,
          mailingName: name,
          address: [],
          state: '',
          pin: '',
          gstin: '',
        }));
      },
    }));

    assert.equal(discovery.reachable, true);
    assert.deepEqual(
      discovery.companies.map((c) => c.name),
      ['Centuary Processiing Mill (India) Pvt. Ltd. - (from 1-Apr-24)', 'Century Clothing Demo'],
    );
    assert.equal(
      tallyUrlForCompany(discovery, 'Centuary Processiing Mill (India) Pvt. Ltd. - (from 1-Apr-24)', 'http://localhost:9000'),
      'http://localhost:9000',
    );
    assert.equal(
      tallyUrlForCompany(discovery, '  century clothing demo  ', 'http://localhost:9000'),
      'http://localhost:9001',
    );
  });
});

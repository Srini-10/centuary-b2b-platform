import { describe, expect, it } from 'vitest';
import { categoryInstruction, gaveUpAfter, missingLedger, missingStockCategory, missingStockGroup, missingStockItem } from './tally-refusal.js';

describe('the master Tally says is missing', () => {
  it('reads the category out of a refusal, trailing mark and all', () => {
    expect(missingStockCategory("Tally refused to create Centuary Pure Cambric 60s: Stock Category 'Cambric' does not exist!")).toBe('Cambric');
  });

  it('reads the group, the item and the ledger too', () => {
    expect(missingStockGroup("Stock Group 'Cotton Fabrics' does not exist")).toBe('Cotton Fabrics');
    expect(missingStockItem("Stock Item 'Prince-91 (P)' does not exist!")).toBe('Prince-91 (P)');
    expect(missingLedger("Ledger 'KVR Garments' does not exist!")).toBe('KVR Garments');
  });

  it('says nothing when the refusal is about something else', () => {
    expect(missingStockCategory('fetch failed')).toBe('');
    expect(missingStockCategory("Stock Group 'Cotton Fabrics' does not exist!")).toBe('');
  });
});

describe('what the platform keeps when it stops trying', () => {
  it('keeps the refusal that made it give up', () => {
    expect(gaveUpAfter(5, "Tally refused to create CB-60: Stock Category 'Cambric' does not exist!")).toBe(
      "Gave up after 5 tries: Tally refused to create CB-60: Stock Category 'Cambric' does not exist!; press Retry once Tally is ready for it",
    );
  });

  it('never nests one give-up inside another', () => {
    expect(gaveUpAfter(5, 'Gave up after 5 tries; press Retry once Tally is ready for it')).toBe('Gave up after 5 tries; press Retry once Tally is ready for it');
    expect(gaveUpAfter(5)).toBe('Gave up after 5 tries; press Retry once Tally is ready for it');
  });

  it('names the category the office has to add', () => {
    expect(categoryInstruction('Cambric')).toBe("add 'Cambric' on the Categories screen, then Retry");
  });
});

// Tally refuses a write for a master it hasn't got by naming that master, and that name is the only thing the office can act
// on: it decides what to add, where, and in what order the retry has to run. So the name is read out of the refusal here and
// carried into the message the platform keeps, rather than being flattened into "Gave up after 5 tries".
const namedIn = (master: string) => (message: string): string => new RegExp(`${master} '([^']+)' does not exist`, 'i').exec(message)?.[1] ?? '';

export const missingStockGroup = namedIn('Stock Group');
export const missingStockCategory = namedIn('Stock Category');
export const missingStockItem = namedIn('Stock Item');
export const missingLedger = namedIn('Ledger');

// A category the platform has never been told about has no row to send, so nothing can heal it: the office has to name it first.
export const categoryInstruction = (category: string) => `add '${category}' on the Categories screen, then Retry`;

// Five tries against the same missing master all say the same thing, so the last refusal is what the office needs to read —
// unless that last message is itself a give-up, which would put a give-up inside a give-up.
export const gaveUpAfter = (tries: number, last = '') => {
  const cause = last && !/^Gave up after/i.test(last) ? `: ${last}` : '';
  return `Gave up after ${tries} tries${cause}; press Retry once Tally is ready for it`;
};

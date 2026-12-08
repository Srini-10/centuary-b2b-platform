import http from 'node:http';
import { find, parseXml, text } from './xml.ts';
import { esc } from './tally-xml.ts';

export type MockTallyBehavior =
  | 'success'
  | 'ready'
  | 'no_company'
  | 'wrong_company'
  | 'timeout'
  | 'error'
  | 'duplicate_number'
  | 'locked_period'
  | 'missing_ledger'
  | 'missing_item'
  | 'response_dropped';

export interface StoredMockVoucher {
  voucherNo: string;
  voucherType: string;
  guid: string;
  alterId?: number;
  amount?: number;
  party?: string;
  narration?: string;
  address?: string[];
  items?: string[];
  transporter?: string;
  reason?: string;
  action?: string;
  isCancelled?: boolean;
}

export interface MockTallyServer {
  url: string;
  port: number;
  setBehavior(b: MockTallyBehavior, customMessage?: string): void;
  setOrderBehavior(key: string, b: MockTallyBehavior): void;
  setOpenCompany(name: string): void;
  setImportDelay(ms: number): void;
  setDelayAfterStore(ms: number): void;
  setPreventDuplicates(prevent: boolean): void;
  storeVoucher(v: StoredMockVoucher): void;
  removeVoucher(voucherNo: string): void;
  getStoredVouchers(): StoredMockVoucher[];
  close(): Promise<void>;
  getLastRequestBody(): string;
  getRequestsCount(): number;
  getRequestLog(): Array<{ timestamp: string; method?: string; body: string }>;
  clearRequestLog(): void;
  getCreateRequestCount(voucherNo?: string): number;
  getAcceptedCreateCount(voucherNo?: string): number;
}

function closeMockHttpServer(server: http.Server): Promise<void> {
  return new Promise<void>((done) => {
    (server as { closeAllConnections?: () => void }).closeAllConnections?.();
    server.close(() => done());
  });
}

function handleCzSingleVoucherLookup(
  lastRequestBody: string,
  storedVouchers: Map<string, StoredMockVoucher>,
  res: http.ServerResponse,
) {
  const matchNo = /\$VoucherNumber:"([^"]+)"/i.exec(lastRequestBody) || /<VOUCHERNUMBER>([^<]+)<\/VOUCHERNUMBER>/i.exec(lastRequestBody);
  const rawNo = matchNo ? matchNo[1] : '';
  const decodedVNo = text(parseXml(`<T>${rawNo}</T>`), 'T') || rawNo;
  const found = decodedVNo ? storedVouchers.get(decodedVNo) : undefined;
  if (!found) {
    res.end(`<ENVELOPE><BODY><DATA><COLLECTION></COLLECTION></DATA></BODY></ENVELOPE>`);
    return;
  }
  res.end(
    `<ENVELOPE><BODY><DATA><COLLECTION><VOUCHER>` +
      `<VOUCHERNUMBER>${esc(found.voucherNo)}</VOUCHERNUMBER>` +
      `<VOUCHERTYPENAME>${esc(found.voucherType || 'App Sales Order')}</VOUCHERTYPENAME>` +
      `<GUID>${esc(found.guid)}</GUID>` +
      `<REMOTEID>${esc(found.guid)}</REMOTEID>` +
      `<ALTERID>${found.alterId || 501}</ALTERID>` +
      `<AMOUNT>${found.amount || 1000}</AMOUNT>` +
      (found.isCancelled ? `<ISCANCELLED>Yes</ISCANCELLED>` : '') +
      `</VOUCHER></COLLECTION></DATA></BODY></ENVELOPE>`,
  );
}

function handleCzLookupOrVerify(
  lastRequestBody: string,
  storedVouchers: Map<string, StoredMockVoucher>,
  res: http.ServerResponse,
): boolean {
  if (lastRequestBody.includes('CzSingleVoucher')) {
    handleCzSingleVoucherLookup(lastRequestBody, storedVouchers, res);
    return true;
  }

  if (lastRequestBody.includes('CzReconciliation')) {
    const vList = [...storedVouchers.values()]
      .map(
        (v) =>
          `<VOUCHER><VOUCHERNUMBER>${v.voucherNo}</VOUCHERNUMBER><VOUCHERTYPENAME>${v.voucherType || 'App Sales Order'}</VOUCHERTYPENAME><GUID>${v.guid}</GUID><ALTERID>${v.alterId || 501}</ALTERID><AMOUNT>${v.amount || 1000}</AMOUNT></VOUCHER>`,
      )
      .join('');
    res.end(`<ENVELOPE><BODY><DATA><COLLECTION>${vList}</COLLECTION></DATA></BODY></ENVELOPE>`);
    return true;
  }

  if (lastRequestBody.includes('CzVerifyVchType')) {
    res.end(
      `<ENVELOPE><BODY><DATA><COLLECTION>` +
        `<VOUCHERTYPE NAME="App Sales Order"><NAME>App Sales Order</NAME><PARENT>Sales Order</PARENT><NUMBERINGMETHOD>Manual</NUMBERINGMETHOD><PREVENTDUPLICATES>Yes</PREVENTDUPLICATES></VOUCHERTYPE>` +
        `</COLLECTION></DATA></BODY></ENVELOPE>`,
    );
    return true;
  }

  if (lastRequestBody.includes('CzVerifyLedger') || lastRequestBody.includes('CzVerifyParty')) {
    const lMatch = /\$Name:"([^"]+)"/.exec(lastRequestBody);
    const lName = lMatch ? lMatch[1] : 'Domestic Sales';
    res.end(
      `<ENVELOPE><BODY><DATA><COLLECTION>` +
        `<LEDGER NAME="${lName}"><NAME>${lName}</NAME><PARENT>Sales Accounts</PARENT></LEDGER>` +
        `</COLLECTION></DATA></BODY></ENVELOPE>`,
    );
    return true;
  }

  if (lastRequestBody.includes('CzVerifyItem')) {
    const iMatch = /\$Name:"([^"]+)"/.exec(lastRequestBody);
    const iName = iMatch ? iMatch[1] : 'Premium Poplin';
    res.end(
      `<ENVELOPE><BODY><DATA><COLLECTION>` +
        `<STOCKITEM NAME="${iName}"><NAME>${iName}</NAME><BASEUNITS>Mtr</BASEUNITS></STOCKITEM>` +
        `</COLLECTION></DATA></BODY></ENVELOPE>`,
    );
    return true;
  }

  if (lastRequestBody.includes('CzVchTypeCheck')) {
    const m = /\$Name\s*=\s*"([^"]+)"/i.exec(lastRequestBody);
    const name = m ? m[1] : '';
    const ok = ['sales order', 'delivery note', 'receipt'].includes(name.toLowerCase());
    res.end(
      `<ENVELOPE><BODY><DATA><COLLECTION>` +
        (ok ? `<VOUCHERTYPE NAME="${esc(name)}"><NAME>${esc(name)}</NAME><NUMBERINGMETHOD>Manual</NUMBERINGMETHOD></VOUCHERTYPE>` : '') +
        `</COLLECTION></DATA></BODY></ENVELOPE>`,
    );
    return true;
  }

  if (lastRequestBody.includes('CzMaster')) {
    const m = /\$Name\s*=\s*"([^"]+)"/i.exec(lastRequestBody);
    const name = m ? m[1] : '';
    const isMissing = /unknown|missing/i.test(name);
    const tagType = /<TYPE>StockItem<\/TYPE>/i.test(lastRequestBody) ? 'STOCKITEM' : 'LEDGER';
    res.end(
      `<ENVELOPE><BODY><DATA><COLLECTION>` +
        (!isMissing && name ? `<${tagType} NAME="${esc(name)}"><NAME>${esc(name)}</NAME></${tagType}>` : '') +
        `</COLLECTION></DATA></BODY></ENVELOPE>`,
    );
    return true;
  }

  if (lastRequestBody.includes('CzGodowns')) {
    res.end(
      `<ENVELOPE><BODY><DATA><COLLECTION>` +
        `<GODOWN NAME="Main Location"><NAME>Main Location</NAME></GODOWN>` +
        `</COLLECTION></DATA></BODY></ENVELOPE>`,
    );
    return true;
  }

  return false;
}

type MockVoucherStoreState = {
  behavior: MockTallyBehavior;
  preventDuplicates: boolean;
  storedVouchers: Map<string, StoredMockVoucher>;
  orderBehaviors: Map<string, MockTallyBehavior>;
  createRequests: string[];
  acceptedCreates: string[];
};

function validateMockVoucherImport(
  lastRequestBody: string,
  vNo: string,
  isCreate: boolean,
  state: MockVoucherStoreState,
  res: http.ServerResponse,
): boolean {
  if (state.behavior === 'missing_item' || state.orderBehaviors.get(vNo) === 'missing_item' || /STOCKITEMNAME>[^<]*(?:Unknown|Missing)/i.test(lastRequestBody)) {
    res.end(
      `<ENVELOPE><BODY><DATA><IMPORTRESULT><CREATED>0</CREATED><ALTERED>0</ALTERED><DELETED>0</DELETED><LASTVCHID>0</LASTVCHID></IMPORTRESULT></DATA><LINEERROR>Stock Item 'Unknown Silk Fabric' does not exist</LINEERROR></BODY></ENVELOPE>`,
    );
    return false;
  }

  if (isCreate && vNo) state.createRequests.push(vNo);
  if (isCreate && state.preventDuplicates && vNo && state.storedVouchers.has(vNo)) {
    res.end(
      `<ENVELOPE><BODY><DATA><IMPORTRESULT><CREATED>0</CREATED><ALTERED>0</ALTERED><DELETED>0</DELETED><LASTVCHID>0</LASTVCHID></IMPORTRESULT></DATA><LINEERROR>Duplicate voucher number not allowed: voucher number already exists in App Sales Order</LINEERROR></BODY></ENVELOPE>`,
    );
    return false;
  }
  if (isCreate && vNo) state.acceptedCreates.push(vNo);
  return true;
}

function upsertStoredMockVoucher(
  vchNode: ReturnType<typeof find>[number],
  lastRequestBody: string,
  vNo: string,
  guid: string,
  vchType: string,
  action: string,
  state: MockVoucherStoreState,
): void {
  const isCancel = action === 'Cancel' || /<ISCANCELLED>Yes<\/ISCANCELLED>/i.test(lastRequestBody);
  const existing = state.storedVouchers.get(vNo);
  const items = find(vchNode, 'ALLINVENTORYENTRIES.LIST').map((e) => text(e, 'STOCKITEMNAME'));
  const address = find(vchNode, 'ADDRESS').map((a) => a.text);
  const transporter = text(vchNode, 'TRANSPORTER') || text(vchNode, 'SHIPPEDBY') || text(vchNode, 'BASICSHIPPEDBY');
  const narration = text(vchNode, 'NARRATION');
  const nextItems = items.length > 0 ? items : existing?.items;
  state.storedVouchers.set(vNo, {
    voucherNo: vNo,
    voucherType: vchType,
    guid,
    alterId: existing?.alterId ? existing.alterId + 1 : 501 + state.storedVouchers.size,
    amount: isCancel ? 0 : 1000,
    party: text(vchNode, 'PARTYLEDGERNAME') || existing?.party,
    narration: narration || existing?.narration,
    address: address.length > 0 ? address : existing?.address,
    items: isCancel ? [] : nextItems,
    transporter: transporter || existing?.transporter,
    reason: narration,
    action,
    isCancelled: isCancel || existing?.isCancelled || false,
  });
}

function storeMockVoucherFromXml(
  lastRequestBody: string,
  state: MockVoucherStoreState,
  res: http.ServerResponse,
): boolean {
  const parsed = parseXml(lastRequestBody);
  const vchNode = find(parsed, 'VOUCHER')[0];
  const vNo = vchNode ? (text(vchNode, 'VOUCHERNUMBER') || vchNode.attrs['TAGVALUE'] || '') : '';
  const guid = vchNode ? text(vchNode, 'GUID') : '';
  const vchType = vchNode ? (text(vchNode, 'VOUCHERTYPENAME') || vchNode.attrs['VCHTYPE'] || 'App Sales Order') : 'App Sales Order';
  const action = vchNode?.attrs['ACTION'] || (/ACTION="Create"/i.test(lastRequestBody) ? 'Create' : 'Alter');
  const isCreate = action === 'Create';

  if (!validateMockVoucherImport(lastRequestBody, vNo, isCreate, state, res)) return false;
  if (vNo && guid && vchNode) {
    upsertStoredMockVoucher(vchNode, lastRequestBody, vNo, guid, vchType, action, state);
  }
  return true;
}

async function handleVoucherImport(
  lastRequestBody: string,
  state: {
    behavior: MockTallyBehavior;
    importDelayMs: number;
    delayAfterStoreMs: number;
    preventDuplicates: boolean;
    storedVouchers: Map<string, StoredMockVoucher>;
    orderBehaviors: Map<string, MockTallyBehavior>;
    createRequests: string[];
    acceptedCreates: string[];
  },
  res: http.ServerResponse,
): Promise<void> {
  if (state.importDelayMs > 0) {
    await new Promise((r) => setTimeout(r, state.importDelayMs));
  }

  const behaviorErrors: Partial<Record<MockTallyBehavior, string>> = {
    duplicate_number: 'Duplicate voucher number not allowed: voucher number already exists',
    locked_period: 'Date is before locked period for company',
    missing_ledger: "Ledger 'Special Output CGST' does not exist",
  };
  const errText = behaviorErrors[state.behavior];
  if (errText) {
    res.end(`<ENVELOPE><BODY><DATA><IMPORTRESULT><CREATED>0</CREATED><ALTERED>0</ALTERED><DELETED>0</DELETED><LASTVCHID>0</LASTVCHID></IMPORTRESULT></DATA><LINEERROR>${errText}</LINEERROR></BODY></ENVELOPE>`);
    return;
  }

  if (!storeMockVoucherFromXml(lastRequestBody, state, res)) return;

  if (state.delayAfterStoreMs > 0) {
    await new Promise((r) => setTimeout(r, state.delayAfterStoreMs));
  }

  res.end(
    `<ENVELOPE><BODY><DATA><IMPORTRESULT><CREATED>1</CREATED><ALTERED>0</ALTERED><DELETED>0</DELETED><LASTVCHID>501</LASTVCHID><ALTERID>501</ALTERID></IMPORTRESULT></DATA></BODY></ENVELOPE>`,
  );
}

export function createMockTallyServer(initialBehavior: MockTallyBehavior = 'ready'): Promise<MockTallyServer> {
  return new Promise((resolve) => {
    let behavior = initialBehavior;
    let customMsg = '';
    let openCompany = 'Centuary Processing Mills';
    let lastRequestBody = '';
    let reqCount = 0;
    let importDelayMs = 0;
    let delayAfterStoreMs = 0;
    let preventDuplicates = true;
    const storedVouchers = new Map<string, StoredMockVoucher>();
    const orderBehaviors = new Map<string, MockTallyBehavior>();
    const requestLog: Array<{ timestamp: string; method?: string; body: string }> = [];
    const createRequests: string[] = [];
    const acceptedCreates: string[] = [];

    const server = http.createServer((req, res) => {
      reqCount++;
      const chunks: Buffer[] = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', async () => {
        lastRequestBody = Buffer.concat(chunks).toString('utf8');
        requestLog.push({ timestamp: new Date().toISOString(), method: req.method, body: lastRequestBody });

        if (behavior === 'timeout') {
          // Do not reply within 10s (timeout)
          const timer = setTimeout(() => {
            if (!res.writableEnded) {
              res.writeHead(200, { 'Content-Type': 'text/xml' });
              res.end('<ENVELOPE></ENVELOPE>');
            }
          }, 15000);
          timer.unref();
          return;
        }

        if (behavior === 'response_dropped' && (lastRequestBody.includes('<VOUCHER') || lastRequestBody.includes('IMPORTDATA'))) {
          // Drop connection / destroy socket immediately on voucher import
          req.socket.destroy();
          return;
        }

        res.writeHead(200, { 'Content-Type': 'text/xml; charset=utf-8' });

        if (handleCzLookupOrVerify(lastRequestBody, storedVouchers, res)) {
          return;
        }

        // Voucher import (Create, Alter, Cancel)
        if (lastRequestBody.includes('<VOUCHER') || lastRequestBody.includes('IMPORTDATA')) {
          await handleVoucherImport(
            lastRequestBody,
            {
              behavior,
              importDelayMs,
              delayAfterStoreMs,
              preventDuplicates,
              storedVouchers,
              orderBehaviors,
              createRequests,
              acceptedCreates,
            },
            res,
          );
          return;
        }

        // Ping / Readiness check
        if (behavior === 'no_company') {
          res.end(
            `<ENVELOPE><HEADER><VERSION>1</VERSION></HEADER><BODY><DATA><COLLECTION></COLLECTION></DATA></BODY></ENVELOPE>`,
          );
          return;
        }

        if (behavior === 'wrong_company') {
          res.end(
            `<ENVELOPE><HEADER><VERSION>1</VERSION></HEADER><BODY><DATA><COLLECTION>` +
              `<COMPANY NAME="Unrelated Textiles LLP"><NAME>Unrelated Textiles LLP</NAME></COMPANY>` +
              `</COLLECTION></DATA></BODY></ENVELOPE>`,
          );
          return;
        }

        if (behavior === 'error') {
          res.end(`<ENVELOPE><BODY><LINEERROR>${customMsg || 'Internal calculation error'}</LINEERROR></BODY></ENVELOPE>`);
          return;
        }

        // Default readiness / ping response: company is open and ready
        res.end(
          `<ENVELOPE><HEADER><VERSION>1</VERSION></HEADER><BODY><DATA><COLLECTION>` +
            `<COMPANY NAME="${openCompany}"><NAME>${openCompany}</NAME></COMPANY>` +
            `</COLLECTION></DATA></BODY></ENVELOPE>`,
        );
      });
    });

    server.listen(0, '127.0.0.1', () => {
      const addr = server.address() as any;
      const port = addr.port;
      const url = `http://127.0.0.1:${port}`;
      resolve({
        url,
        port,
        setBehavior(b: MockTallyBehavior, msg?: string) {
          behavior = b;
          customMsg = msg || '';
        },
        setOrderBehavior(key: string, b: MockTallyBehavior) {
          orderBehaviors.set(key, b);
        },
        setOpenCompany(name: string) {
          openCompany = name;
        },
        setImportDelay(ms: number) {
          importDelayMs = ms;
        },
        setDelayAfterStore(ms: number) {
          delayAfterStoreMs = ms;
        },
        setPreventDuplicates(prevent: boolean) {
          preventDuplicates = prevent;
        },
        storeVoucher(v: StoredMockVoucher) {
          storedVouchers.set(v.voucherNo, v);
        },
        removeVoucher(voucherNo: string) {
          storedVouchers.delete(voucherNo);
        },
        getStoredVouchers() {
          return [...storedVouchers.values()];
        },
        close() {
          return closeMockHttpServer(server);
        },
        getLastRequestBody() {
          return lastRequestBody;
        },
        getRequestsCount() {
          return reqCount;
        },
        getRequestLog() {
          return [...requestLog];
        },
        clearRequestLog() {
          requestLog.length = 0;
          createRequests.length = 0;
          acceptedCreates.length = 0;
        },
        getCreateRequestCount(voucherNo?: string) {
          if (!voucherNo) return createRequests.length;
          return createRequests.filter((v) => v === voucherNo).length;
        },
        getAcceptedCreateCount(voucherNo?: string) {
          if (!voucherNo) return acceptedCreates.length;
          return acceptedCreates.filter((v) => v === voucherNo).length;
        },
      });
    });
  });
}

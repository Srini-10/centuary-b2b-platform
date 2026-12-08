const assert = require('node:assert');
const http = require('node:http');
const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const { test } = require('node:test');

console.log('[Test] Running tally-diagnose mock-Tally tests...');

// Start a mock Tally HTTP server
let mockCompanyName = 'Century Clothing Demo';
const server = http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c.toString('utf8')));
  req.on('end', () => {
    res.writeHead(200, { 'Content-Type': 'text/xml; charset=utf-8' });
    if (body.includes('Company Info')) {
      res.end(`
        <ENVELOPE>
          <HEADER><STATUS>1</STATUS></HEADER>
          <BODY><DATA><COLLECTION>
            <COMPANY>
              <BASICCOMPANYFORMALNAME>${mockCompanyName}</BASICCOMPANYFORMALNAME>
              <NAME>${mockCompanyName}</NAME>
            </COMPANY>
          </COLLECTION></DATA></BODY>
        </ENVELOPE>
      `);
      return;
    }
    if (body.includes('CzAllVouchers')) {
      res.end(`
        <ENVELOPE>
          <HEADER><STATUS>1</STATUS></HEADER>
          <BODY><DATA><COLLECTION>
            <VOUCHER>
              <GUID>mock-guid-16-a</GUID>
              <VOUCHERNUMBER>16/26-27</VOUCHERNUMBER>
              <DATE>20261101</DATE>
              <VOUCHERTYPENAME>Sales Order</VOUCHERTYPENAME>
              <PARTYLEDGERNAME>Agent party</PARTYLEDGERNAME>
              <AMOUNT>154500.00</AMOUNT>
              <REFERENCE>16/26-27</REFERENCE>
              <BASICORDERREF>16/26-27</BASICORDERREF>
              <ISCANCELLED>No</ISCANCELLED>
              <ISOPTIONAL>No</ISOPTIONAL>
            </VOUCHER>
            <VOUCHER>
              <GUID>mock-guid-16-b</GUID>
              <VOUCHERNUMBER>16/26-27</VOUCHERNUMBER>
              <DATE>20261102</DATE>
              <VOUCHERTYPENAME>Sales Order</VOUCHERTYPENAME>
              <PARTYLEDGERNAME>Agent party</PARTYLEDGERNAME>
              <AMOUNT>154500.00</AMOUNT>
              <REFERENCE>16/26-27</REFERENCE>
              <BASICORDERREF>16/26-27</BASICORDERREF>
              <ISCANCELLED>Yes</ISCANCELLED>
              <ISOPTIONAL>No</ISOPTIONAL>
            </VOUCHER>
            <VOUCHER>
              <GUID>mock-guid-17</GUID>
              <VOUCHERNUMBER>17/26-27</VOUCHERNUMBER>
              <DATE>20261103</DATE>
              <VOUCHERTYPENAME>Sales Order</VOUCHERTYPENAME>
              <PARTYLEDGERNAME>KVR Garments</PARTYLEDGERNAME>
              <AMOUNT>44400.00</AMOUNT>
              <REFERENCE>17/26-27</REFERENCE>
              <BASICORDERREF>17/26-27</BASICORDERREF>
              <ISCANCELLED>No</ISCANCELLED>
              <ISOPTIONAL>No</ISOPTIONAL>
            </VOUCHER>
          </COLLECTION></DATA></BODY>
        </ENVELOPE>
      `);
      return;
    }
    if (body.includes('CzAllLedgers')) {
      res.end(`
        <ENVELOPE>
          <HEADER><STATUS>1</STATUS></HEADER>
          <BODY><DATA><COLLECTION>
            <LEDGER NAME="Tirupur Knit Fashions">
              <NAME>Tirupur Knit Fashions</NAME>
              <DELIVERYPLACE>Tirupur</DELIVERYPLACE>
              <TRANSPORTNAME>Kataria Transport Company</TRANSPORTNAME>
              <MAILINGNAME>Tirupur Knit Fashions</MAILINGNAME>
            </LEDGER>
            <LEDGER NAME="Custom UDF Party">
              <NAME>Custom UDF Party</NAME>
              <DELIVERYPLACE>Erode Special</DELIVERYPLACE>
              <UDF:CZTRANSPORT>Custom Fast Transport SearchSecret123</UDF:CZTRANSPORT>
            </LEDGER>
          </COLLECTION></DATA></BODY>
        </ENVELOPE>
      `);
      return;
    }
    // Default response for voucher/ledger detail exports
    res.end(`
      <ENVELOPE>
        <HEADER><STATUS>1</STATUS></HEADER>
        <BODY><DATA><COLLECTION>
          <LEDGER NAME="Tirupur Knit Fashions">
            <NAME>Tirupur Knit Fashions</NAME>
            <ADDRESS.LIST>
              <ADDRESS>14 Avinashi Road</ADDRESS>
              <ADDRESS>Tirupur – 641603</ADDRESS>
            </ADDRESS.LIST>
            <DELIVERYPLACE>Tirupur</DELIVERYPLACE>
            <TRANSPORTNAME>Kataria Transport Company</TRANSPORTNAME>
          </LEDGER>
        </COLLECTION></DATA></BODY>
      </ENVELOPE>
    `);
  });
});

server.listen(9876, '127.0.0.1', async () => {
  const scriptPath = path.resolve(__dirname, 'tally-diagnose.cjs');

  // Test 1: Refusal when wrong company is active
  mockCompanyName = 'Some Other Company';
  const refusalProc = spawn(process.execPath, [scriptPath], {
    env: { ...process.env, TALLY_URL: 'http://127.0.0.1:9876' },
  });
  let refusalErr = '';
  refusalProc.stderr.on('data', (d) => (refusalErr += d.toString()));
  refusalProc.on('close', (code) => {
    assert.strictEqual(code, 1, 'Should exit with code 1 when company does not match');
    assert.ok(refusalErr.includes('Refusing to run'), 'Error output must mention refusal');
    assert.ok(refusalErr.includes('Some Other Company'), 'Error output must mention active company');

    // Test 2: Success when "Century Clothing Demo" is active in full mode
    mockCompanyName = 'Century Clothing Demo';
    const successProc = spawn(process.execPath, [scriptPath, '--full'], {
      env: { ...process.env, TALLY_URL: 'http://127.0.0.1:9876', NON_INTERACTIVE: 'true' },
    });
    let successOut = '';
    successProc.stdout.on('data', (d) => (successOut += d.toString()));
    successProc.on('close', (successCode) => {
      assert.strictEqual(successCode, 0, 'Should exit with code 0 on success');
      assert.ok(successOut.includes('Active company in Tally: "Century Clothing Demo"'), 'Must print active company');
      assert.ok(successOut.includes('ALL CHECKS COMPLETED SUCCESSFULLY'), 'Must log completion');
      assert.ok(successOut.includes('Found 1 duplicate voucher number(s) in Tally'), 'Must detect duplicate voucher 16/26-27');
      assert.ok(successOut.includes('Custom/UDF ledgers saved: 1'), 'Must save UDF ledger');

      // Check directory contents
      const dirMatch = successOut.match(/Output directory: ([^\n\r]+)/);
      assert.ok(dirMatch, 'Must print Output directory');
      const outDir = dirMatch[1].trim();
      assert.ok(fs.existsSync(path.join(outDir, 'duplicate_vouchers.json')), 'Must write duplicate_vouchers.json');
      assert.ok(fs.existsSync(path.join(outDir, 'delivery_transport_tags_scan.json')), 'Must write delivery_transport_tags_scan.json');
      assert.ok(fs.existsSync(path.join(outDir, 'udf_ledger_custom_udf_party.xml')), 'Must write udf_ledger_custom_udf_party.xml');

      // Cleanup generated diagnostic directory
      if (fs.existsSync(outDir)) {
        fs.rmSync(outDir, { recursive: true, force: true });
      }

      // Test 3: Check mode with repeatable --ledger flag and --find-value
      const checkProc = spawn(process.execPath, [scriptPath, '--ledger', 'Agent party', '--find-value', 'SearchSecret123'], {
        env: { ...process.env, TALLY_URL: 'http://127.0.0.1:9876' },
      });
      let checkOut = '';
      checkProc.stdout.on('data', (d) => (checkOut += d.toString()));
      checkProc.on('close', (checkCode) => {
        assert.strictEqual(checkCode, 0, 'Check mode with --ledger and --find-value should exit 0');
        assert.ok(checkOut.includes('Exporting ledger: "Tirupur Knit Fashions"'), 'Must check default ledger');
        assert.ok(checkOut.includes('Exporting ledger: "Agent party"'), 'Must check passed ledger');
        assert.ok(checkOut.includes('<DELIVERYPLACE>: "Tirupur"'), 'Must extract DELIVERYPLACE');
        assert.ok(checkOut.includes('<TRANSPORTNAME>: "Kataria Transport Company"'), 'Must extract TRANSPORTNAME');
        assert.ok(checkOut.includes('[Found Match for "SearchSecret123"]'), 'Must find search value');
        assert.ok(checkOut.includes('Ledger: "Custom UDF Party"'), 'Must name matching ledger');

        // Cleanup check directory
        const checkDirMatch = checkOut.match(/Output directory: ([^\n\r]+)/);
        if (checkDirMatch && fs.existsSync(checkDirMatch[1].trim())) {
          fs.rmSync(checkDirMatch[1].trim(), { recursive: true, force: true });
        }

        // Test 4: --company override and --timeout
        mockCompanyName = 'Centuary Weaving Mills';
        const customCompProc = spawn(process.execPath, [scriptPath, '--company', 'Centuary Weaving Mills', '--timeout', '5000'], {
          env: { ...process.env, TALLY_URL: 'http://127.0.0.1:9876' },
        });
        let customOut = '';
        customCompProc.stdout.on('data', (d) => (customOut += d.toString()));
        customCompProc.on('close', (customCode) => {
          assert.strictEqual(customCode, 0, '--company override should succeed');
          assert.ok(customOut.includes('Active company verified: "Centuary Weaving Mills"'), 'Must verify custom company');
          assert.ok(customOut.includes('EXACT XML REQUEST TO TALLY'), 'Must print exact XML request');

          const customDirMatch = customOut.match(/Output directory: ([^\n\r]+)/);
          if (customDirMatch && fs.existsSync(customDirMatch[1].trim())) {
            fs.rmSync(customDirMatch[1].trim(), { recursive: true, force: true });
          }

          server.close(() => {
            console.log('[Test] All tally-diagnose mock tests passed!');
          });
        });
      });
    });
  });
});

test('tally-diagnose test suite loaded', () => {
  assert.ok(server);
});

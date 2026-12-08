# Centuary Tally Connector

The connector links TallyPrime to the Centuary ordering platform. It runs on the Windows PC that runs TallyPrime and
works with every company loaded in TallyPrime that Centuary has switched on for the platform.

From each company it **reads**:

- sales invoices, with the order number and LR number the accountant enters;
- receipts, set against those invoices;
- stock item closing quantities;
- party ledgers under Sundry Debtors, stock groups and stock items, so changes made in Tally reach the platform — an
  item's **Sort No.** and **Dimension** arrive as the product's Sort no. and Width, the **rate** the item holds as its
  Price, and its Part No. stays the accountant's own. The platform names the Tally fields to read on every check-in, so a
  Tally that keeps them under a different name is covered without replacing the connector.

The first sync of a company reads its whole book, from the first day its Tally books cover, so a company switched on
years into its bookkeeping still brings its old invoices, payments and parties across. Nothing has to be reset on the PC.

Into each company it **writes** what the office does on the platform:

- a party ledger under Sundry Debtors for each new customer, and changes to its address, GSTIN and contact details;
- a stock group for each category and a stock item for each fabric (name, short number as alias, group, unit, Sort No. and Dimension);
- a Tally **stock category** for each category the office adds on the platform, and a rename of one;
- a **Sales Order** for each order the office approves, with the platform's order number as its reference.

It **never** writes invoices, receipts or balances, and never deletes a ledger. When the same party or item was changed
both in Tally and on the platform between two syncs, **Tally's version is kept** and the platform notes it. The
connector opens nothing to the internet: it talks to TallyPrime on the same PC (port 9000) and to the Centuary platform
over HTTPS.

## What you need

- The Windows PC that runs TallyPrime: Windows 10 or 11, or Windows Server 2016 or later, 64-bit.
- TallyPrime, with every company that trades on the platform.
- Internet access from that PC to the platform address Centuary gives you (outgoing HTTPS, port 443).
- Administrator rights on the PC, for the final install step.
- From Centuary: the **platform address** and a **connector key**. Centuary creates the key on the platform's Tally
  screen. Keep it private: it is what lets the connector post to Centuary's books.

## 1. Turn on TallyPrime's server

1. Open TallyPrime and load **every** company that trades on the platform (F3 → Load Company for each).
2. Press **F1 (Help) → Settings → Connectivity → Client/Server configuration**.
3. Set **TallyPrime acts as** to **Both** (or **Server**).
4. Set **Port** to **9000**.
5. Save, then restart TallyPrime.

TallyPrime must stay open, with those companies loaded, whenever the connector should sync.

Run **one** TallyPrime only. A second TallyPrime window takes port 9000 as well, and the connector may reach the one
with no company loaded.

### For the Sales Orders

In each company, switch on the **Sales Order** voucher type, which TallyPrime keeps inactive at first: **Alter →
Voucher Type → Sales Order**, set **Activate this Voucher Type** to **Yes** and accept (Ctrl+A). No setting in F11
is needed. Leave TallyPrime on the Gateway of Tally afterwards; a screen left open slows the connector down.

The Sales Orders are booked to the party's ledger. A discount or GST line is written only when the order carries one,
under the names set for that company on the platform (**Trade Discount**, **Output CGST**, **Output SGST** by default);
a Sales Order needs no separate sales ledger.

Edits travel both ways: an order changed on the platform alters its Sales Order in Tally, and a Sales Order changed in
Tally updates the order on the platform at the connector's next check-in (within about half a minute).

## 2. Put the connector in place

Unzip the package to `C:\Centuary\TallyConnector`. The folder holds:

| File | What it is |
|---|---|
| `centuary-tally-connector.cmd` | The command you run |
| `centuary-tally-connector.cjs` | The connector itself |
| `node.exe` | The official Node.js runtime it runs on |
| `README.md` | This guide |

`node.exe` is only the runtime; opening it on its own shows a `>` prompt (close it with Ctrl+C twice). Always run
`centuary-tally-connector`, from Command Prompt as below or by double-clicking it for setup.

## 3. Check that Tally answers

1. Open **Command Prompt**.
2. Go to the folder:

   ```
   cd C:\Centuary\TallyConnector
   ```

3. Run the check:

   ```
   centuary-tally-connector check
   ```

The first lines should read **OK** for TallyPrime and list the loaded companies. The platform line reads **FAIL** until
step 5. That is expected.

## 4. Send Centuary a sample

```
centuary-tally-connector export-samples
```

This creates a `samples-…` folder with one folder per loaded company: the last 7 days of vouchers, the parties and stock
items, how the connector reads each one, and `import-dryrun.txt`, which shows what the connector would write for one of
your parties, one stock item and a Sales Order (it is only shown, nothing is sent). To cover more days, add a number,
for example `export-samples 30`.

**Zip that folder and send it to Centuary only.** It contains your vouchers. Centuary uses it to confirm that invoices,
receipts and stock are read exactly as your office enters them.

## 5. Connect to the Centuary platform

When Centuary sends the platform address and the connector key, run:

```
centuary-tally-connector setup
```

1. Enter the platform address and the key.
2. Press Enter to keep `http://localhost:9000` as the TallyPrime address.

The check runs straight after, and every line should read **OK**. Each loaded company shows as synced, or as not yet
switched on in the platform; Centuary switches companies on from the platform's Companies screen.

## 6. Start it with Windows

1. Open **Command Prompt as administrator** (right-click → Run as administrator).
2. Go to the folder and install:

   ```
   cd C:\Centuary\TallyConnector
   centuary-tally-connector install
   ```

The connector now starts with Windows, runs in the background, and restarts itself within a minute if it ever stops.

- **Checking in:** every 30 seconds it checks in with the platform.
- **When it writes:** at the check-in after the office changes a customer, category or fabric, or approves an order.
- **When it reads:** on the platform's schedule (every 30 minutes by default), or at once when the office presses
  **Sync now** on the platform's Tally screen for a company. Waiting changes are always written first.
- **Logs:** a day's activity is written to `C:\Centuary\TallyConnector\logs`.

## Updating

From version 1.2.9 the connector updates itself: when the platform runs with a newer connector, the running one downloads
it, checks it against the platform's checksum, replaces `centuary-tally-connector.cjs` and restarts on it within a minute.
The log says `Updated to …`. Nothing needs doing at the PC.

Only when moving up to 1.2.9 from an older version, open **Command Prompt as administrator** and:

1. Run `centuary-tally-connector uninstall` in `C:\Centuary\TallyConnector`.
2. Unzip the new package over the same folder, replacing the files. Your settings and logs stay.
3. Run `centuary-tally-connector install`.

## How entries must look in Tally

These entries are how the platform matches Tally's vouchers to its orders.

- **Order number.** In each sales invoice for a platform order, press **Ctrl+I (More Details) → Order Details** and
  enter the platform's order number, for example `ORD-1036`, in **Other References** (or in **Order No(s)** if order
  processing is switched on). The Reference No. or the narration also work.
  Press Ctrl+I on the empty line below the items: pressed on an item line, it opens that item's details instead.
- **LR number.** Press **Ctrl+I → Dispatch Details** and enter it in **Bill of Lading/LR-RR No.** Once it is there,
  the platform marks the order dispatched. **Dispatched through** and **Destination** show on the platform's invoice
  as transport and booked-to.
- **Receipts.** Set each receipt against its invoice in the bill-wise details (**Agst Ref**, with the invoice number).
  A receipt kept as an advance or on account reaches the platform once it is set against the invoice.
- **Ledger names.** The connector recognises tax, discount and round-off lines by these words in the ledger name:
  - `CGST`, `SGST` (or `UTGST`) and `IGST`;
  - `Discount`;
  - `Round` (for round-off).

  If your ledgers are named differently, tell Centuary. The matching words can be changed in `connector.json`.

The connector reads vouchers dated from a month before the first platform order onward; older years are never read.
Sales without an order number (walk-in parties, sales made off the platform) and receipts for those sales are left
alone. The exception is an invoice for a customer who has a platform order packed and waiting for its invoice: it
shows on the platform's Tally screen, so the office can add the order number in Tally. Any invoice or receipt the
platform can't place shows there too, where the office can retry it or enter it by hand.

## Commands

| Command | What it does |
|---|---|
| `centuary-tally-connector setup` | Enter the platform address, connector key and TallyPrime address |
| `centuary-tally-connector check` | Test the connection to TallyPrime and to the Centuary platform, company by company |
| `centuary-tally-connector export-samples [days]` | Save each company's recent vouchers, parties and stock for Centuary to check |
| `centuary-tally-connector sync` | Write the waiting changes and read every synced company now |
| `centuary-tally-connector install` | Start with Windows and run now (as administrator) |
| `centuary-tally-connector uninstall` | Stop starting with Windows (as administrator) |

## If something is wrong

| What you see | What to do |
|---|---|
| "TallyPrime doesn't answer" | TallyPrime is closed, or its server is off. Repeat step 1 and keep TallyPrime open. |
| "the connector key was not accepted" | Centuary has issued a new key. Run `setup` again with the new key. |
| A company "isn't synced" | It is loaded in Tally but not switched on in the platform yet. Ask Centuary. |
| "Tally refused to …" on the platform's Tally screen | Tally didn't take a write, for example a missing ledger or voucher type. Fix it in Tally, then press **Retry** there. |
| "Couldn't reach the Centuary platform" | The PC can't reach the platform address. Check the internet connection and the firewall for outgoing HTTPS. |
| "security certificate was not accepted" | An antivirus or proxy is inspecting HTTPS. Allow the platform address in it, or send the latest log to Centuary. |
| Anything else | Send the latest file from the `logs` folder to Centuary. |

## For developers

- **Build:** `pnpm --filter @cz/tally-connector build` bundles the connector into
  `dist/centuary-tally-connector.cjs`. It has no runtime dependencies.
- **Package:** `pnpm --filter @cz/tally-connector package` assembles `release/` with the latest Node.js 24 runtime
  for Windows, ready to zip.
- **Local settings:** `connector.json` beside the script holds the settings.
- **Environment overrides:** `CZ_API_URL`, `CZ_CONNECTOR_KEY`, `TALLY_URL` and `CZ_CONNECTOR_HOME` take precedence over
  the file. Which companies sync is decided on the platform.

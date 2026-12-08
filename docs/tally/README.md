# Test the Centuary ⇄ Tally data (Postman or terminal)

The Tally connector (`apps/tally-connector`) writes approved orders and recorded payments into Tally for you. This kit sends Tally
the same kind of data by hand, straight to Tally's own HTTP port, so you can see each field land in Tally without the app: handy for
checking a Tally setup, and for confirming the field names before the connector runs against it.

**Not yet run against your Tally.** The field names (tags) are the standard TallyPrime ones. Your Tally renames some labels
(Transporter Name, Delivery Place, Line / Agent Name), so step 3 below tells us the real names.

## 1. Switch Tally on for outside requests (once, on the PC that runs Tally)

TallyPrime → **F1 Help → Settings → Connectivity → Client/Server configuration** → set *TallyPrime acts as* **Server** (or Both),
port **9000**. Open the company *Century Clothing Demo*.

Check in a browser on that PC: `http://localhost:9000` must say **TallyPrime Server is Running**.
To test from your Mac, use the PC's address instead (for example `http://192.168.1.20:9000`) and allow port 9000 in Windows Firewall.

## 2. Use Postman

1. Postman → **Import** → `docs/tally/centuary-tally.postman_collection.json`.
2. Open the collection → **Variables** → set `tallyUrl` and `company` (exactly as Tally shows it).
3. Run the requests in order (folders: *Read from Tally*, *Send to Tally*, *Check and clean up*).

If the company name contains `&`, type it as `&amp;` in the Postman `company` variable (the terminal script does this for you).

Or from the terminal (same requests):

```sh
cd docs/tally
export TALLY_URL=http://192.168.1.20:9000 COMPANY="Century Clothing Demo"
./tally-curl.sh ping
./tally-curl.sh company          # seller details
./tally-curl.sh sales-ledgers    # seller ledger dropdown
./tally-curl.sh stock-items      # the stock items the connector reads as products
./tally-curl.sh stock-categories # product "Category" dropdown
./tally-curl.sh discover         # every field on your Sales Orders (run this first)
./tally-curl.sh create-order     # what the app sends when an order is approved
./tally-curl.sh create-receipt   # a payment recorded in the app
./tally-curl.sh verify-orders
VOUCHER_NO="2/26-27" VOUCHER_DATE=20261011 ./tally-curl.sh delete-order   # clean up
```

## 3. What to check, in order

| Step | Do | You should see |
|---|---|---|
| Ping | `ping` | `TallyPrime Server is Running` |
| Fetch ledgers | `sales-ledgers` | `Intra State Sales` in the list |
| Fetch items | `stock-items` | `Prince-91 (P)` and your other items |
| Fetch categories | `stock-categories` | your stock categories |
| **Discover** | `discover` | your existing order `1/26-27` with all its fields. Note the tag names beside the order number, the transporter, the delivery place and the line/agent name |
| Send an order | `create-order` | a reply with `<CREATED>1</CREATED>` (or an error text, send it to me) |
| Look in Tally | Gateway → Display → Sales Order Register | a new order for **Jain Textiles**, 1000 Mtr of **Prince-91 (P)**, voucher number given by Tally (auto, like `2/26-27`) |
| Open that voucher | | **Order no.** `ORD-TEST-001` (not the voucher number), Party Details → Dispatch Details: **Transporter Name** `TEST Transport Co`, **Delivery Place** `TEST Godown, Salem`, **Line / Agent Name** `Jinesh Jain`; **Narration** `Delivery: Ready Delivery \| Transport: TEST Transport Co \| Customer remarks: … \| Volume discount (2%): Rs. 1,500` |
| Send a payment | `create-receipt` | a Receipt of Rs. 5,000 from Jain Textiles in the Cash ledger |
| Read it back | `verify-receipts` | the receipt, so payments flow both ways |
| Clean up | `delete-order` | the test order is gone |

If a field is empty in Tally, the tag name for it is different in your Tally: send me the `discover` answer and I will fix the
one line (`TALLY_TAGS` in `packages/domain/src/tally-xml.ts`), then run `pnpm gen` to rebuild this kit.

## What is sent where

| Field in the app | Goes to Tally field |
|---|---|
| Order number (`ORD-1043`) | Order no. (Tally keeps its own voucher number, `1/26-27` style) |
| Fulfilment → Transport | Dispatch Details → Transporter Name (blank for "No preference" and "Customer pickup at mill") |
| Delivery place typed on the order, else the party's address | Dispatch Details → Delivery Place |
| The order's agent (blank for direct parties) | Dispatch Details → Line / Agent Name |
| Delivery type, dispatch date, expected delivery, transport, customer remarks, volume discount, other discounts | Narration |
| The product's Tally stock item | Stock item name on each line |
| Short number (ST) | Never sent |
| Seller ledger (chosen from Tally) | Sales ledger on each line |

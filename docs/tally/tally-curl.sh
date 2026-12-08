#!/usr/bin/env bash
# Test what the Centuary app sends to / reads from TallyPrime, from the terminal.
#   TALLY_URL=http://192.168.1.20:9000 COMPANY="Century Clothing Demo" ./tally-curl.sh <step>
# Steps: ping company sales-ledgers stock-items stock-categories party-ledgers discover create-order create-receipt
#        verify-orders verify-receipts delete-order (needs VOUCHER_NO and VOUCHER_DATE=YYYYMMDD)
set -euo pipefail
cd "$(dirname "$0")"
TALLY_URL="${TALLY_URL:-http://localhost:9000}"
COMPANY="${COMPANY:-Century Clothing Demo}"
step="${1:-ping}"
case "$step" in
  ping) curl -s "$TALLY_URL"; echo; exit 0 ;;
  company) f=01-company ;;
  sales-ledgers) f=02-sales-ledgers ;;
  stock-items) f=03-stock-items ;;
  stock-categories) f=04-stock-categories ;;
  party-ledgers) f=05-party-ledgers ;;
  discover) f=06-discover-sales-order-fields ;;
  create-order) f=10-create-sales-order ;;
  create-receipt) f=11-create-receipt ;;
  verify-orders) f=20-verify-sales-orders ;;
  verify-receipts) f=21-verify-receipts ;;
  delete-order) f=30-delete-test-sales-order ;;
  *) echo "unknown step: $step"; exit 1 ;;
esac
# Fill the {{placeholders}}; the company name is XML-escaped, so "A & B Textiles" is safe
body=$(COMPANY="$COMPANY" VOUCHER_NO="${VOUCHER_NO:-}" VOUCHER_DATE="${VOUCHER_DATE:-}" perl -pe 'BEGIN { sub esc { my $s = shift; my $q = chr(39); $s =~ s/&/&amp;/g; $s =~ s/</&lt;/g; $s =~ s/>/&gt;/g; $s =~ s/"/&quot;/g; $s =~ s/$q/&apos;/g; return $s } } s/[{][{]company[}][}]/esc($ENV{COMPANY})/ge; s/[{][{]voucherNo[}][}]/esc($ENV{VOUCHER_NO})/ge; s/[{][{]voucherDate[}][}]/esc($ENV{VOUCHER_DATE})/ge;' "xml/$f.xml")
tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT
curl -s -X POST "$TALLY_URL" -H 'Content-Type: text/xml; charset=utf-8' --data-binary "$body" -o "$tmp"
# Tally often answers in UTF-16; show it as text either way
if [ "$(head -c2 "$tmp" | xxd -p)" = "fffe" ]; then iconv -f UTF-16 -t UTF-8 "$tmp"; else cat "$tmp"; fi
echo

# Skin coach beta

The app stays free. This branch introduces no subscription or automated health data export.

## Before testing

Use a new native build for camera, image picker and iOS Vision changes. The web export verifies bundling only. Use synthetic labels and consenting test subjects. Verify the following on physical devices.

- Try camera denial, cancellation, poor label photos, corrected text, an unknown barcode and a previously linked barcode. Verify original library images are preserved. Android uses text entry for labels.
- Start as a guest. Record a routine, log both periods, undo a step and restart. Switch to an account and back. Verify profile and journal separation. Guests on the same device share guest storage.
- Confirm that no follow-up is retained without explicit action. Save a baseline and two follow-ups, review each angle and test deletion after restart. Check interruption during save and full storage. Older unassigned data is erased separately under Privacy.
- Check equivalent category guidance with zero approved items. Test stale prices, avoid-list matches, budgets, duplicate actives and unavailable links. Never interpret absence of an ingredient match as proof of safety.
- Test large text, screen reader navigation, the adjustable photo divider and cancellation of share sheets. Check challenge invitations for absence of personal details.
- Compare results across lighting conditions and skin tones before making any accuracy claims.

## Weekly catalog review

Run `node scripts/catalog-audit.mjs` for the queue or pass a search term to narrow it. Use `--json` for structured output. This checks stored records only. Verify actual stock, current package ingredients, exclusions, official URL, price, commercial disclosures and reviewer decisions using the catalog process in consumer-catalog.md. Prioritize basic cleanser, moisturizer and sun protection coverage. Do not promote previews to fill gaps.

## Aggregate reporting

Pipe one monthly JSON object into `node scripts/affiliate-report.mjs`. Required integer fields are activeUsers, clicks, orders, repeatOrders, salesCents, commissionCents, reversalsCents, analysisCostCents and otherCostCents. Use USD and the same period throughout. Enter gross commissions before reversals. The output is a local summary for manual review. There is no automated payout reconciliation. Use the optional reporter below to post a verified month.

## Bright OS

From the local dashboard host, supply AGENT_API_TOKEN through the dashboard environment only. Keep it out of Expo. Run `node scripts/bright-os-affiliates.mjs` to check the connection without writing. A signed-in owner must first create exactly one vAIne brand. To import verified monthly aggregate totals, pipe the same JSON input into `node scripts/bright-os-affiliates.mjs --publish YYYY-MM`. This writes a dedicated vaineAffiliateMonths metric, preserves other metrics, verifies returned totals and refuses to replace an existing month. It leaves weekly revenue and costs alone. Avoid concurrent edits during import.

Review contribution after costs and returns alongside retention. Do not share raw photos, personal identifiers, notes or health information with affiliate networks.

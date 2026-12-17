// Read-only queue. Never promote a row based on price or affiliate availability.
import { readFileSync } from 'node:fs';
const rows = JSON.parse(
  readFileSync(
    new URL('../src/data/consumerCatalog.generated.json', import.meta.url),
    'utf8',
  ),
);
const quotes=JSON.parse(readFileSync(new URL('../src/data/catalogPrices.json', import.meta.url),'utf8'));
const queue = rows.map((r) => {
  if (r.active && r.catalogState==='catalog_approved' && quotes.listPrices[r.productId]?.currency===r.currencyCode && (!r.priceVerifiedAtIso || r.priceVerifiedAtIso<quotes.verified)) r.priceVerifiedAtIso=quotes.verified;
  const age = (Date.now() - Date.parse(r.priceVerifiedAtIso)) / 86400000;
  const reasons = [];
  if (r.catalogState !== 'catalog_approved') reasons.push(r.catalogState);
  if (r.blocker) reasons.push(r.blocker);
  if (!r.approximatePriceCents || !(age >= 0 && age <= 90))
    reasons.push('Verify price');
  if (!r.active || r.availabilityStatus !== 'available')
    reasons.push('Verify stock');
  if (!r.keyIngredients?.length) reasons.push('Check ingredients');
  if (!r.nonAffiliateFallbackUrl?.startsWith('https://'))
    reasons.push('Verify fallback URL');
  return {
    id: r.productId,
    name: r.brand + ' ' + r.productName,
    slot: r.routineSlot,
    status: r.catalogState,
    source: r.nonAffiliateFallbackUrl,
    reviewed: r.lastReviewedAtIso,
    evidence: r.evidenceReviewStatus,
    reasons,
  };
});
const counts = Object.fromEntries(
  [...new Set(queue.map((r) => r.status))].map((s) => [
    s,
    queue.filter((r) => r.status === s).length,
  ]),
);
if (process.argv.includes('--json'))
  console.log(JSON.stringify({ counts, queue }, null, 2));
else {
  console.table(counts);
  const filter = process.argv[2]?.toLowerCase() ?? '';
  console.table(
    queue
      .filter(
        (r) =>
          r.reasons.length && JSON.stringify(r).toLowerCase().includes(filter),
      )
      .map((r) => ({ id: r.id, slot: r.slot, issues: r.reasons.join(' | ') })),
  );
}

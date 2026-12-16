import { sunOptions } from './sunOptions';
import { approvedAddition } from './reviewQueue';
import formulaReview from './formulaReview.json';
import priceReview from './catalogPrices.json';
import generatedEntries from './consumerCatalog.generated.json';
import { applyBetaCatalogTestingOverride, betaCatalogTestingEnabled } from './betaCatalogTesting';
import { commercialBrandOverrides, commercialCatalogOverrides } from './commercialLinks';

/**
 * The reviewed consumer product list.
 *
 * `consumerCatalog.generated.json` is produced from the Longevity Skincare AI
 * Product Database workbook in `data/product-database/` by
 * `scripts/import_product_database.py`; edit the workbook and re-run the
 * script rather than editing the JSON by hand. Every row is validated against
 * `catalogEntrySchema` at runtime and must pass the visibility gate before it
 * can be offered; rows that fail are reported on the product-list screen.
 * Fictional samples cannot enter this list: the schema has no synthetic
 * source value.
 *
 * If this list is ever empty (or fully held back) the app draws routines from
 * the clearly labeled synthetic samples in `prototypeCatalog.ts`. See
 * docs/consumer-catalog.md for the format and the import workflow.
 */
const existing=generatedEntries.map((raw) => {
  const sunscreen=sunOptions.find(s=>s.productId===raw.productId);
  if(sunscreen)return sunscreen;
  const addition = approvedAddition(raw);
  if (addition) return addition;
  // Exact SKU matches only. Formula evidence cannot approve or unblock a product.
  // Keep existing AU lists and their reviewed spelling intact.
  const formula = (formulaReview.records as Record<string, { ingredients: string[] }>)[raw.productId];
  const source = formula && raw.market === 'US'
    ? { ...raw, keyIngredients: formula.ingredients }
    : raw;
  const quote = (priceReview.listPrices as Record<string, { cents: number; currency: string }>)[
    source.productId
  ];
  const entry =
    source.catalogState === 'catalog_approved' &&
    source.active &&
    quote &&
    quote.currency === source.currencyCode &&
    (!source.priceVerifiedAtIso || source.priceVerifiedAtIso < priceReview.verified)
      ? { ...source, approximatePriceCents: quote.cents, priceVerifiedAtIso: priceReview.verified }
      : source;
  const brandOverride = commercialBrandOverrides[entry.brand];
  const override = commercialCatalogOverrides[entry.productId];
  const withBrandCommercialLink = brandOverride ? { ...entry, ...brandOverride } : entry;
  const withCommercialLink = override ? { ...withBrandCommercialLink, ...override } : withBrandCommercialLink;
  return betaCatalogTestingEnabled ? applyBetaCatalogTestingOverride(withCommercialLink) : withCommercialLink;
});

export const consumerCatalogEntries: readonly unknown[] = [
  ...existing,...sunOptions.filter(s=>!generatedEntries.some(raw=>raw.productId===s.productId)),
];

import { describe, expect, test } from 'vitest';
import { consumerCatalogEntries } from '../consumerCatalog';
import generatedEntries from '../consumerCatalog.generated.json';
import { applyBetaCatalogTestingOverride } from '../betaCatalogTesting';
import { approvedPrototypeCatalog } from '../prototypeCatalog';
import { syntheticSkinAnalysis } from '../syntheticAnalysis';
import { catalogEntrySchema } from '../../domain/catalog/catalogEntry';
import { resolveRoutineCatalog } from '../../domain/catalog/catalogResolver';
import { buildSyntheticRoutine, type RoutineSafetyIntake } from '../../domain/recommendations/routineBuilder';

const NOW = '2026-09-05T12:00:00.000Z';

const standardIntake: RoutineSafetyIntake = {
  sensitivityPreference: 'standard',
  pregnancyOrNursing: 'no',
  recentProcedure: 'no',
  knownAllergyOrReaction: 'no',
  currentStrongActives: 'no',
  avoidFragrance: false,
  budgetPreference: 'up_to_50',
  routineProductCount: 4,
};

describe('imported Longevity Skincare product database', () => {
  test('every imported row satisfies the catalog schema and carries no commercial terms', () => {
    expect(consumerCatalogEntries.length).toBeGreaterThanOrEqual(81);
    for (const row of consumerCatalogEntries) expect(() => catalogEntrySchema.parse(row)).not.toThrow();
    expect(JSON.stringify(generatedEntries)).not.toMatch(/commission|affiliate potential|my code|BRANDON|cookie/i);
  });

  test('includes the five governed INBLUEM face-care products with AUD prices and ordinary links', () => {
    const inbluem = generatedEntries
      .map((row) => catalogEntrySchema.parse(row))
      .filter((entry) => entry.brand === 'INBLUEM');

    expect(inbluem).toHaveLength(5);
    expect(inbluem.every((entry) => entry.currencyCode === 'AUD' && entry.market === 'AU')).toBe(true);
    expect(inbluem.every((entry) => entry.approximatePriceCents !== null && entry.priceVerifiedAtIso === '2026-09-07T00:00:00.000Z')).toBe(true);
    expect(inbluem.every((entry) => entry.affiliate === null && entry.nonAffiliateFallbackUrl?.startsWith('https://inbluem.com/products/'))).toBe(true);
    expect(inbluem.map((entry) => entry.productId)).toEqual(expect.arrayContaining([
      'inbluem-finger-lime-repair-serum',
      'inbluem-kakadu-plum-radiance-serum',
      'inbluem-native-hydrosoul-cleansing-and-toning-mist',
      'inbluem-native-sandalwood-face-and-body-oil',
      'inbluem-soul-soap-cleansing-bar-finger-lime-and-eucalyptus',
    ]));
  });

  test('stages FACEgevity with its owner-provided affiliate link without making it recommendable', () => {
    const facegevity = consumerCatalogEntries
      .map((row) => catalogEntrySchema.parse(row))
      .find((entry) => entry.productId === 'healthgevity-facegevity');

    expect(facegevity).toMatchObject({
      brand: 'Healthgevity',
      productName: 'FACEgevity™',
      approximatePriceCents: 14_999,
      catalogState: 'blocked',
      evidenceReviewStatus: 'rejected',
      nonAffiliateFallbackUrl: 'https://healthgev.com/products/facegevity',
      affiliate: {
        network: 'Refersion',
        url: 'https://healthgev.com/products/facegevity?rfsn=7188917.246a77',
      },
    });

    const resolved = resolveRoutineCatalog(consumerCatalogEntries, approvedPrototypeCatalog, NOW);
    expect(resolved.blocked.some(({ entry }) => entry.productId === 'healthgevity-facegevity')).toBe(true);
    expect(resolved.products.some((product) => product.id === 'healthgevity-facegevity')).toBe(false);
  });

  test('enables sufficiently identified topicals as research previews only in beta catalog mode', () => {
    const sourceFacegevity = consumerCatalogEntries
      .map((row) => catalogEntrySchema.parse(row))
      .find((entry) => entry.productId === 'healthgevity-facegevity');
    expect(sourceFacegevity).toBeDefined();

    const betaFacegevity = catalogEntrySchema.parse(applyBetaCatalogTestingOverride(sourceFacegevity));
    expect(betaFacegevity).toEqual(sourceFacegevity);
    expect(betaFacegevity.catalogState).toBe('blocked');

    const blockedSunscreen = catalogEntrySchema.parse(generatedEntries.find((entry) => entry.productId === 'young-goose-bio-shield-spf-40'));
    expect(applyBetaCatalogTestingOverride(blockedSunscreen)).toEqual(blockedSunscreen);

    // A face sunscreen still under review is previewed like other topicals (see the TestFlight override tests).
    const unreviewedSunscreen = catalogEntrySchema.parse(generatedEntries.find((entry) => entry.productId === 'oneskin-os-01-shield-spf-30'));
    expect(catalogEntrySchema.parse(applyBetaCatalogTestingOverride(unreviewedSunscreen)).evidenceReviewStatus).toBe('approved');

    const betaEntries = generatedEntries.map((entry) => applyBetaCatalogTestingOverride(entry));
    const betaCatalog = resolveRoutineCatalog(betaEntries, approvedPrototypeCatalog, NOW);
    expect(betaCatalog.products).toHaveLength(58);
    expect(betaCatalog.products.filter(p=>p.catalogState==='catalog_approved')).toHaveLength(23);
    expect(betaCatalog.products.some(p=>p.id==='alitura-the-clay-mask')).toBe(false);
    expect(betaCatalog.products.some(p => p.id === 'healthgevity-facegevity')).toBe(false);
    expect(betaCatalog.products.filter((product) => product.routineSlot === 'protect')).toHaveLength(5);
    expect(betaCatalog.products.some((product) => product.id === 'young-goose-vampire-exosomes')).toBe(false);
  });

  test('the reviewed list replaces the fictional samples', () => {
    const resolved = resolveRoutineCatalog(consumerCatalogEntries, approvedPrototypeCatalog, NOW);
    expect(resolved.source).toBe('reviewed_catalog');
    expect(resolved.invalid).toHaveLength(0);
    // Rows the sheet marks blocked, out of scope, needing verification, or research-only from the
    // affiliate catalog are held back, each with the reviewer's reason.
    expect(resolved.blocked.length).toBeGreaterThanOrEqual(20);
    expect(resolved.blocked.every(({ reasons }) => reasons.includes('evidence_not_approved') || reasons.includes('inactive'))).toBe(true);
    const bioShield = resolved.blocked.find(({ entry }) => entry.productName === 'BIO-SHIELD SPF 40');
    expect(bioShield?.reasons).toContain('blocked_by_review');
    expect(bioShield?.entry.blocker).toMatch(/Drug Facts/);
    const device = resolved.blocked.find(({ entry }) => entry.brand === 'ZIIP');
    expect(device?.reasons).toContain('out_of_scope');
    // Affiliate research rows are listed with their price but never offered.
    const ordinary = resolved.blocked.find(({ entry }) => entry.brand === 'The Ordinary');
    expect(ordinary?.entry.approximatePriceCents).toBe(600);
    expect(ordinary?.entry.catalogState).toBe('research_only');
    expect(resolved.products.every((product) => product.brandName !== 'The Ordinary')).toBe(true);
    // Bundles, travel sizes, body care, devices, and supplements are listed but never placed in a step.
    expect(resolved.outsideRoutine.length).toBeGreaterThan(20);
    expect(resolved.products.every((product) => product.catalogSource === 'reviewed_research')).toBe(true);
    expect(resolved.products.some((product) => product.brandName === 'vAIne Demo')).toBe(false);
  });

  test('keeps owner approval scoped to the 59 selected records', () => {
    const rows=consumerCatalogEntries.map(row=>catalogEntrySchema.parse(row));
    const approved=rows.filter(row=>row.catalogState==='catalog_approved');
    expect(approved).toHaveLength(59);
    expect(approved.every(row=>!row.blocker && row.evidenceReviewStatus==='approved')).toBe(true);
    expect(rows.filter(row=>row.catalogState==='blocked')).toHaveLength(7);
    expect(rows.filter(row=>row.catalogState==='out_of_scope')).toHaveLength(4);
  });

  test('builds a routine from real products for the sample check-in', () => {
    const resolved = resolveRoutineCatalog(consumerCatalogEntries, approvedPrototypeCatalog, NOW);
    const routine = buildSyntheticRoutine(syntheticSkinAnalysis, standardIntake, resolved.products);
    const named = [...routine.am, ...routine.pm].filter((step) => step.product);
    expect(named.length).toBeGreaterThanOrEqual(4);
    expect(routine.am.find((step) => step.slot === 'cleanse')?.product?.brandName).toBeDefined();
    // Both sunscreens on the list are blocked pending Drug Facts panels, so protection stays category-level.
    expect(routine.am.find((step) => step.slot === 'protect')?.product).toBeNull();
    expect(routine.am.find((step) => step.slot === 'protect')?.noProductReason).toBe('no_products_in_slot');
    expect(named.every((step) => step.product?.catalogState === 'catalog_approved')).toBe(true);
    // Prices captured from the brand pages are verified, so the $50 ceiling applies and is shown.
    expect(routine.pricesUnverified).toBe(false);
    expect(named.every((step) => (step.product?.listPriceCents ?? 0) > 0 && (step.product?.listPriceCents ?? 0) <= 5000)).toBe(true);
    expect(JSON.stringify(routine)).not.toMatch(/affiliate|Affiliate Potential|commission/i);
  });

  test('avoiding fragrance keeps only products the sheet marks fragrance-free', () => {
    const resolved = resolveRoutineCatalog(consumerCatalogEntries, approvedPrototypeCatalog, NOW);
    const routine = buildSyntheticRoutine(syntheticSkinAnalysis, { ...standardIntake, avoidFragrance: true, budgetPreference: 'no_limit' }, resolved.products);
    const named = [...routine.am, ...routine.pm].filter((step) => step.product);
    expect(named.length).toBeGreaterThan(0);
    expect(named.every((step) => !step.product?.exclusionFlags.includes('contains_fragrance'))).toBe(true);
    // Alitura publishes no fragrance-free product, so none can appear here.
    expect(named.some((step) => step.product?.brandName === 'Alitura')).toBe(false);
  });

  test('a named allergen excludes products whose full ingredient list contains it', () => {
    const resolved = resolveRoutineCatalog(consumerCatalogEntries, approvedPrototypeCatalog, NOW);
    const routine = buildSyntheticRoutine(
      syntheticSkinAnalysis,
      { ...standardIntake, knownAllergyOrReaction: 'yes', avoidIngredients: ['lavender', 'chamomile'], budgetPreference: 'no_limit' },
      resolved.products,
    );
    const named = [...routine.am, ...routine.pm].filter((step) => step.product);
    expect(named.some((step) => /ADAPTOGENIC CLEANSER|YOUTH DAILY|YOUTH RESET/.test(step.product?.productName ?? ''))).toBe(false);
  });

  test('pregnancy and sensitivity answers stay conservative until the sheet reviews them', () => {
    const resolved = resolveRoutineCatalog(consumerCatalogEntries, approvedPrototypeCatalog, NOW);
    const pregnant = buildSyntheticRoutine(syntheticSkinAnalysis, { ...standardIntake, pregnancyOrNursing: 'yes' }, resolved.products);
    expect([...pregnant.am, ...pregnant.pm].every((step) => step.product === null)).toBe(true);
    expect(pregnant.am[0].noProductReason).toBe('safety_excluded');
  });

  test('the everyday product types are all represented except sunscreen, which the list has not cleared yet', () => {
    const catalog = resolveRoutineCatalog(consumerCatalogEntries, approvedPrototypeCatalog, NOW);
    const typed = new Set(catalog.products.flatMap((product) => product.productTypes ?? []));
    for (const type of ['cleanser', 'exfoliant', 'moisturizer', 'wrinkle_treatment', 'serum', 'brightening', 'eye_care', 'mask', 'toner_mist', 'face_oil']) {
      expect(typed.has(type as never), type).toBe(true);
    }
    // No sunscreen has cleared review yet, so a sunscreen interest reports
    // "no products of this type" rather than guessing.
    const routine = buildSyntheticRoutine(syntheticSkinAnalysis, { ...standardIntake, productInterests: ['sunscreen'] }, catalog.products);
    expect(routine.interestPicks[0]).toEqual(expect.objectContaining({ product: null, noProductReason: 'no_products_of_type' }));
  });

  test('sunscreen previews are browse-only', () => {
    const previewRows = consumerCatalogEntries.map(applyBetaCatalogTestingOverride);
    const catalog = resolveRoutineCatalog(previewRows, approvedPrototypeCatalog, NOW);
    const sunscreens = catalog.products.filter((product) => product.routineSlot === 'protect');
    expect(sunscreens.map((product) => product.brandName).sort()).toEqual(['Cocokind', 'Marie Veronique', 'OneSkin', 'The INKEY List', 'Versed']);
    // Reviewer-blocked sunscreens stay held back even in the preview.
    expect(catalog.blocked.some(({ entry }) => entry.productName === 'BIO-SHIELD SPF 40')).toBe(true);
    const routine = buildSyntheticRoutine(syntheticSkinAnalysis, { ...standardIntake, productInterests: ['sunscreen'] }, catalog.products);
    const protect = routine.am.find((step) => step.slot === 'protect');
    expect(protect?.product).toBeNull();
    expect(protect?.noProductReason).toBe('held_back_for_review');
    expect(routine.interestPicks[0]?.product).toBeNull();
  });

  test('today, prices verified in August are withheld but their products stay offered', () => {
    const today = '2026-11-18T12:00:00.000Z';
    const catalog = resolveRoutineCatalog(consumerCatalogEntries.map(applyBetaCatalogTestingOverride), approvedPrototypeCatalog, today);
    const inkey = catalog.products.find((product) => product.brandName === 'The INKEY List');
    expect(inkey).toBeDefined();
    expect(inkey?.listPriceCents).toBeNull();
    // Vitali prices were verified in September and are still current.
    expect(catalog.products.find((product) => product.brandName === 'Vitali')?.listPriceCents).toBeGreaterThan(0);
  });

  test('December list prices expire independently of catalog approval',()=>{
    const live=resolveRoutineCatalog(consumerCatalogEntries,approvedPrototypeCatalog,'2026-12-15T12:00:00Z');
    const approved=live.products.filter(p=>p.catalogState==='catalog_approved');
    expect(approved).toHaveLength(23);
    expect(approved.filter(p=>p.listPriceCents!==null)).toHaveLength(22);
    expect(approved.find(p=>p.id==='alitura-the-pearl-cleanser')?.listPriceCents).toBe(5500);
    expect(approved.every(p=>p.exclusionFlags.includes('pregnancy_exclude'))).toBe(true);
  });

  test('a shopping interest adds a pick of that type from the real list', () => {
    const catalog = resolveRoutineCatalog(consumerCatalogEntries, approvedPrototypeCatalog, NOW);
    const routine = buildSyntheticRoutine(
      syntheticSkinAnalysis,
      { ...standardIntake, budgetPreference: 'no_limit', routineProductCount: 6, productInterests: ['exfoliant', 'eye_care'] },
      catalog.products,
    );
    expect(routine.interestPicks.map((pick) => pick.interest)).toEqual(['exfoliant', 'eye_care']);
    for (const pick of routine.interestPicks) {
      expect(pick.product, pick.interest).not.toBeNull();
      expect(pick.product?.productTypes).toContain(pick.interest);
    }
  });
});

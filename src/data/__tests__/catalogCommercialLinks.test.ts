import { describe, expect, test } from 'vitest';
import { catalogEntrySchema } from '../../domain/catalog/catalogEntry';
import { getCatalogCommercialLink, reviewedLinks } from '../catalogCommercialLinks';
import { consumerCatalogEntries } from '../consumerCatalog';

describe('catalog commercial links', () => {
  test('blocks rejected products even when an affiliate URL exists', () => {
    expect(getCatalogCommercialLink('healthgevity-facegevity')).toBeNull();
  });

  test('honors operational holds after owner approval',()=>{
    expect(getCatalogCommercialLink('alitura-the-clay-mask')).toBeNull();
    expect(getCatalogCommercialLink('young-goose-bio-retinol')).toBeNull();
    expect(getCatalogCommercialLink('alitura-the-pearl-cleanser')?.affiliateRelationship).toBe('affiliate');
  });

  function approvedLink(id: string) {
    const entry = consumerCatalogEntries.map(row => catalogEntrySchema.parse(row)).find(row => row.productId === id);
    return reviewedLinks([{ ...entry, active:true, availabilityStatus:'available', catalogState: 'catalog_approved', evidenceReviewStatus: 'approved', blocker: null }])[0];
  }

  test('uses the owner-provided Alitura offer for every Alitura product', () => {
    const alituraProducts = consumerCatalogEntries
      .map((row) => catalogEntrySchema.parse(row))
      .filter((entry) => entry.brand === 'Alitura');

    expect(alituraProducts).toHaveLength(21);
    for (const product of alituraProducts) {
      expect(approvedLink(product.productId)).toEqual({
        productId: product.productId,
        destinationUrl: 'https://alituranaturals.pxf.io/55ZjBD',
        affiliateRelationship: 'affiliate',
        disclosure: 'Affiliate link — use code DRBRIGHT for 20% off. vAIne may earn a commission if you buy through this link.',
        sourceLinkStatus: 'linked',
        reviewStatus: 'approved',
      });
    }
  });

  test('uses the owner-provided Sky and Sol offer for every Sky and Sol product', () => {
    const skyAndSolProducts = consumerCatalogEntries
      .map((row) => catalogEntrySchema.parse(row))
      .filter((entry) => entry.brand === 'Sky and Sol');

    expect(skyAndSolProducts).toHaveLength(3);
    for (const product of skyAndSolProducts) {
      expect(product.nonAffiliateFallbackUrl).toBe('https://skyandsol.co/pages/shop');
      expect(approvedLink(product.productId)).toEqual({
        productId: product.productId,
        destinationUrl: 'https://skyandsol.co/pages/shop?lc_ambassador_id=Y3VzdG9tZXI6NjUyMjI0OQ',
        affiliateRelationship: 'affiliate',
        disclosure: 'Affiliate link — use code BRANDON at checkout. vAIne may earn a commission if you buy through this link.',
        sourceLinkStatus: 'linked',
        reviewStatus: 'approved',
      });
    }
  });

  test('uses a non-affiliate catalog URL without inventing a disclosure', () => {
    expect(approvedLink('young-goose-youth-reset')).toMatchObject({
      productId: 'young-goose-youth-reset',
      destinationUrl: 'https://www.younggoose.com/collections/all',
      affiliateRelationship: 'none',
      disclosure: null,
    });
  });

  test('does not attach a link to an unknown or fictional product', () => {
    expect(getCatalogCommercialLink('not-in-the-reviewed-catalog')).toBeNull();
  });
});

import { expect, test } from 'vitest';
import {queue,expandedIds} from '../reviewQueue';
import review from '../formulaReview.json';
import generated from '../consumerCatalog.generated.json';
import { consumerCatalogEntries } from '../consumerCatalog';
import { catalogEntrySchema } from '../../domain/catalog/catalogEntry';

test('formula sources resolve to exact catalog IDs and preserve commercial gates', () => {
  const rows = consumerCatalogEntries.map(row => catalogEntrySchema.parse(row));
  for (const [id, record] of Object.entries(review.records)) {
    const source = generated.find(row => row.productId === id)!;
    const row = rows.find(item => item.productId === id)!;
    expect(record.url).toMatch(/^https:\/\//);
    expect(record.ingredients.every(x => x.trim() && !/NOT_PUBLISHED|https:|†/.test(x))).toBe(true);
    expect(row.catalogState).toBe(queue.some(q=>q.id===id)||expandedIds.includes(id)?'catalog_approved':source.catalogState);
    expect(row.active).toBe(source.active);
    if (source.market === 'US') expect(row.keyIngredients).toEqual(record.ingredients);
  }
});

test('preserves chemical names and separates variants and soap base', () => {
  const records = review.records;
  expect(records['the-ordinary-retinal-0-2-pct-emulsion'].ingredients).toContain('Retinal');
  expect(records['oneskin-os-01-shield-spf-30'].note).toMatch(/untinted/i);
  expect(records['inbluem-soul-soap-cleansing-bar-finger-lime-and-eucalyptus'].ingredients).toContain('Hemp Seed Oil');
  expect(records['alitura-the-clay-mask'].ingredients).toHaveLength(9);
});

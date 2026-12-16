import { consumerCatalogEntries } from './consumerCatalog';
import review from './formulaReview.json';
import { assessConsumerVisibility, catalogEntrySchema } from '../domain/catalog/catalogEntry';

const records = review.records as Record<string,{source:string;note:string;ingredients:string[]}>;
const rows = consumerCatalogEntries.flatMap(raw=>{
  const result = catalogEntrySchema.safeParse(raw);
  return result.success ? [result.data] : [];
});
export function directory(now:string, query='', filter='All') {
  const terms = query.toLowerCase().trim().split(/\s+/);
  return rows.flatMap(row=>{
    const visible = !assessConsumerVisibility(row,now).length;
    const group = row.catalogState==='research_only' ? 'Research'
      : !visible || row.catalogState!=='catalog_approved' ? 'On hold'
      : row.routineSlot ? 'Routine' : 'Other care';
    if (filter!=='All' && group!==filter) return [];
    const record = records[row.productId];
    const items = (record?.ingredients ?? row.keyIngredients).filter(x=>!/NOT_PUBLISHED|not listed/i.test(x));
    const index = [row.brand,row.productName,row.category,...items].join(' ').toLowerCase();
    if (!terms.every(t=>index.includes(t))) return [];
    const reason = group==='Routine' ? 'Available for matching. Individual filters still apply.'
      : group==='Other care' ? 'No facial routine step assigned.'
      : group==='Research' ? 'Research only. Product review is incomplete.'
      : 'Unavailable for recommendations. Identity, review, scope or availability requirements are unmet.';
    const source = record ? [record.source, review.reviewed,record.note].filter(Boolean).join(' · ')
      : 'Workbook notes · May be incomplete';
    return [{row,group,reason,source,items}];
  }).sort((a,b)=>a.row.brand.localeCompare(b.row.brand)||a.row.productName.localeCompare(b.row.productName));
}

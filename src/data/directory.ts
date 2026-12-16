import { isPriceStale, type CatalogEntry } from '../domain/catalog/catalogEntry';
import { consumerCatalogEntries } from './consumerCatalog';
import sunscreens from './sunReview.json';
import holds from './reviewReasons.json';
import review from './formulaReview.json';
import { assessConsumerVisibility, catalogEntrySchema } from '../domain/catalog/catalogEntry';

const records = review.records as Record<string,{source:string;note:string;ingredients:string[]}>;
const rows = consumerCatalogEntries.flatMap(raw=>{
  const result = catalogEntrySchema.safeParse(raw);
  return result.success ? [result.data] : [];
});
export const careAreas = ['All care','Eyes','Lips','Neck & chest','Body','Travel','Sets','Serums','Oils','Masks & polish','Peptides','Sun care','Devices'] as const;
function areas(row:CatalogEntry) {
  const name=row.productName+' '+row.category;
  return [
    /eye|lash/i.test(name) && 'Eyes',
    /\blips?\b|adaptogloss/i.test(name) && 'Lips',
    /neck|chest/i.test(name) && 'Neck & chest',
    (row.productKind==='body'||/\bbody\b/i.test(name)) && 'Body',
    row.productKind==='travel_size' && 'Travel',
    row.productKind==='bundle' && 'Sets',
    /serum/i.test(name) && 'Serums',
    /\boil\b/i.test(name) && 'Oils',
    row.productKind!=='device' && /mask|polish|scrub|exfolia/i.test(name) && 'Masks & polish',
    /peptide|ghk-cu/i.test(name+' '+row.keyIngredients.join(' ')) && 'Peptides',
    /spf|sunscreen/i.test(name) && 'Sun care',
    row.productKind==='device' && 'Devices',
  ].filter((v):v is string=>!!v);
}
export function directory(now:string, query='', filter='All', area='All care') {
  const terms = query.toLowerCase().trim().split(/\s+/);
  return rows.flatMap(row=>{
    const sections=areas(row);
    if(area!=='All care' && !sections.includes(area))return [];
    const visible = !assessConsumerVisibility(row,now).length;
    const group = row.catalogState==='research_only' ? 'Research'
      : !visible || row.catalogState!=='catalog_approved' ? 'On hold'
      : row.routineSlot ? 'Routine' : 'Other care';
    if (filter!=='All' && group!==filter) return [];
    const record = records[row.productId];
    const items = (record?.ingredients ?? row.keyIngredients).filter(x=>!/NOT_PUBLISHED|not listed/i.test(x));
    const index = [row.brand,row.productName,row.category,...items].join(' ').toLowerCase();
    if (!terms.every(t=>index.includes(t))) return [];
    const sun=sunscreens.find(s=>s.id===row.productId);
    const hold=sun ? row.blocker : (holds as Record<string,string>)[row.productId];
    const reason = group==='Routine' ? 'Available for matching. Individual filters still apply.'
      : hold ? hold
      : sun && group==='Other care' ? 'Body sunscreen · Open area routines for body and outdoor options.'
      : group==='Other care' ? (row.productKind==='bundle'?'The kit is listed as a set. Review its individual formulas separately.':row.productKind==='travel_size'?'Travel format. Check the exact label against the standard size before substituting.':'Body care is listed separately from facial routines.')
      : group==='Research' ? 'Research only. Product review is incomplete.'
      : 'Unavailable for recommendations. Identity, review, scope or availability requirements are unmet.';
    const source = sun ? 'Brand and US Drug Facts · '+sun.size+' · 2026-12-15' : record ? [record.source, review.reviewed,record.note].filter(Boolean).join(' · ')
      : 'Workbook notes · May be incomplete';
    const price=visible && row.catalogState==='catalog_approved' && !isPriceStale(row,now) && row.approximatePriceCents!==null
      ? row.currencyCode+' '+(row.approximatePriceCents/100).toFixed(2):null;
    return [{row,group,reason,source,items,price,sections}];
  }).sort((a,b)=>a.row.brand.localeCompare(b.row.brand)||a.row.productName.localeCompare(b.row.productName));
}

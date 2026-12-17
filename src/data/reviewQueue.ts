import { catalogEntrySchema, type CatalogEntry } from '../domain/catalog/catalogEntry';
import review from './formulaReview.json';

import approved from './ownerReviewDecember.json';
import expansion from './expansionReview.json';

export const expandedIds = Object.keys(expansion);
function expandedCandidate<T extends {productId:string}>(raw:T):CatalogEntry|null {
  if(!Object.prototype.hasOwnProperty.call(expansion,raw.productId))return null;
  const id=raw.productId as keyof typeof expansion;
  const {row,formula,cents,category,size,tags}=expansion[id];
  if(JSON.stringify(row)!==JSON.stringify(raw) ||
     JSON.stringify(review.records[id])!==JSON.stringify(formula) ||
     formula.source!=='Brand' || !row.active || row.productKind!=='single' ||
     !row.routineSlot || row.market!=='US' || row.currencyCode!=='USD' ||
     row.evidenceReviewStatus!=='pending' || row.catalogState!=='research_only')return null;
  const targeted=/retinal|retinol|exfoliant/i.test(category);
  const result=catalogEntrySchema.safeParse({...row,category,skinConcernTags:tags,
    keyIngredients:formula.ingredients,priceVerifiedAtIso:'2026-12-15T00:00:00.000Z',
    approximatePriceCents:cents,lastReviewedAtIso:'2026-12-15T00:00:00.000Z',
    availabilityStatus:'available',nonAffiliateFallbackUrl:formula.url,affiliate:null,
    catalogState:'catalog_approved',evidenceReviewStatus:'approved',blocker:null,
    sourceNotes:{...row.sourceNotes,verificationLevel:'US brand formula and product listing',
      notes:['Reviewed December 15, 2026.',size?'Price for '+size+'.':'',formula.note].filter(Boolean).join(' '),
      recommendationLogic:null,whenToUse:targeted?'Evening only. Follow the label.':null,
      caution:targeted?'Check current directions. Review other strong actives before combining.':'Check your current label for changes.'}});
  return result.success?result.data:null;
}

// Owner approved these three US records on December 15, 2026. Changes require review.
export function approvedAddition<T extends {productId:string}>(raw:T):CatalogEntry|null {
  const item=queue.find(q=>q.id===raw.productId);
  if(!item) return expandedCandidate(raw);
  const pinned=approved[item.id];
  if(JSON.stringify(raw)!==JSON.stringify(pinned.row) ||
     JSON.stringify(review.records[item.id])!==JSON.stringify(pinned.formula)) return null;
  return stagedCandidate(catalogEntrySchema.parse({...raw,keyIngredients:pinned.formula.ingredients}));
}

export const queue = [
  { id:'epicutis-lipid-serum', title:'Lipid Serum', price:25000, slot:'support',
    page:'https://epicutis.com/products/lipid-serum', caution:'Check the current bottle and directions.' },
  { id:'the-ordinary-niacinamide-10-pct-plus-zinc-1-pct', title:'Niacinamide 10% + Zinc 1%', price:600, slot:'support',
    page:'https://theordinary.com/en-us/niacinamide-10-zinc-1-serum-100436.html', caution:'Use according to label. Check for overlapping niacinamide products.' },
  { id:'oneskin-os-01-shield-spf-30', title:'OS-01 FACE SPF 30 · Untinted', price:5600, slot:'protect',
    page:'https://www.oneskin.co/products/os-01-face-spf', caution:'Untinted only. Check Drug Facts on your package for directions and warnings.' },
] as const;

function stagedCandidate(row:CatalogEntry):CatalogEntry|null {
  const item=queue.find(q=>q.id===row.productId);
  if (!item || !row.active || row.market!=='US' || row.currencyCode!=='USD' ||
    row.catalogState!=='research_only' || row.productKind!=='single' || row.evidenceReviewStatus!=='pending' ||
    row.availabilityStatus==='discontinued') return null;
  const evidence=review.records[item.id];
  if (JSON.stringify(row.keyIngredients)!==JSON.stringify(evidence.ingredients)) return null;
  return catalogEntrySchema.parse({...row,productName:item.title,routineSlot:item.slot,
    category:item.slot==='protect'?'Facial sunscreen':'Face serum',
    skinConcernTags:item.slot==='protect'?['appearance.sun_exposure_signs_visible']:row.skinConcernTags,
    priceVerifiedAtIso:'2026-12-15T00:00:00.000Z',approximatePriceCents:item.price,
    lastReviewedAtIso:'2026-12-15T00:00:00.000Z',availabilityStatus:'available',
    nonAffiliateFallbackUrl:item.page,affiliate:null,catalogState:'catalog_approved',
    evidenceReviewStatus:'approved',blocker:null,
    sourceNotes:{...row.sourceNotes,notes:'US label reviewed December 15, 2026. Check current packaging.',
      verificationLevel:'US product and ingredient page',recommendationLogic:null,whenToUse:null,caution:item.caution}});
}

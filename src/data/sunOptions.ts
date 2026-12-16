import {catalogEntrySchema,type CatalogEntry} from '../domain/catalog/catalogEntry';
import products from './sunReview.json';

// Only reviewed US variants. A held row stays research-only in both release modes.
const enabled: readonly string[] = ["hero-force-shield-spf-30","badger-sport-spf-40","oneskin-os-01-body-spf"];
export function sunOption(item:typeof products[number], active:boolean):CatalogEntry {
  const face=item.area==='face';
  return catalogEntrySchema.parse({
    schemaVersion:'catalog_entry_v1',productId:item.id,brand:item.brand,productName:item.title,
    category:face?'Face sunscreen':'Body sunscreen',productKind:face?'single':'body',routineSlot:face?'protect':null,
    keyIngredients:item.ingredients,skinConcernTags:['appearance.sun_exposure_signs_visible'],skinTypeCompatibility:['unknown'],
    sensitivityCaution:null,pregnancyNursingStatus:'not_reviewed',allergyCautions:[],fragranceStatus:'unknown',
    crueltyFreeStatus:'unknown',veganStatus:'unknown',approximatePriceCents:item.cents,currencyCode:'USD',
    priceVerifiedAtIso:'2026-12-15T00:00:00.000Z',affiliate:null,nonAffiliateFallbackUrl:item.page,market:'US',
    availabilityStatus:'available',source:'editorial',lastReviewedAtIso:'2026-12-15T00:00:00.000Z',
    active,catalogState:active?'catalog_approved':'research_only',evidenceReviewStatus:active?'approved':'pending',
    blocker:active?null:'US label checked. Awaiting catalog approval.',
    sourceNotes:{sourceFile:null,sourceRow:null,priority:null,verificationLevel:'Brand and US Drug Facts',
      findings:'Sun protection',bestFor:null,whenToUse:'Morning and before outdoor exposure.',
      caution:face?'Face. Use a water-resistant sunscreen when swimming or sweating. Follow Drug Facts.':
        'Body. Reapply after 80 minutes of swimming or sweating, immediately after towel drying and at least every two hours.',
      recommendationLogic:null,notes:'US package · '+item.size+'. Follow current Drug Facts.'},
  });
}
export const sunOptions=products.map(item=>sunOption(item,enabled.includes(item.id)));

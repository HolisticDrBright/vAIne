import type {ProductCandidate} from '../recommendations/eligibility';
import {evaluateProductEligibility} from '../recommendations/eligibility';
import {allowedSlotsFor, budgetMaximumCents, buildSafetyProfile, namedProductsHiddenFor} from '../recommendations/routineBuilder';
import type {LocalProfile} from '../profile/localProfile';

export function selectionReason(product:ProductCandidate,profile:LocalProfile) {
  const intake=profile.routineIntake;
  if(profile.productDecisions?.notForMe.includes(product.id)) return 'You set this aside. Review your saved choices before adding it again.';
  if(!intake || profile.lastCheckIn?.mode!=='live') return 'Complete a live check-in and save routine preferences to see a personal match.';
  if(profile.lastCheckIn.qualityDecision!=='accepted') return 'A new photo is needed to check this match.';
  if(profile.lastCheckIn.result.professionalReview.recommended) return 'Follow the professional review guidance on your check-in.';
  if(namedProductsHiddenFor(intake))return 'Product matches are paused by your reaction history.';
  const reasons=evaluateProductEligibility(product,buildSafetyProfile(intake),[]).reasons;
  if(reasons.includes('allergy_match'))return 'A recorded ingredient matches your avoid list.';
  if(reasons.includes('duplicate_active_family'))return 'An active family overlaps with a product you already use.';
  if(reasons.includes('sensitivity_exclusion'))return 'Your fragrance or sensitivity filter excludes this formula or requires more information.';
  if(reasons.length || !allowedSlotsFor(intake).has(product.routineSlot)) return 'This step is held by your safety preferences or the available evidence.';
  const each=budgetMaximumCents[intake.budgetPreference];
  const total=budgetMaximumCents[intake.totalBudget??'no_limit'];
  const owned=profile.shelf?.some(s=>s.productId===product.id);
  if(each!==null || (!owned && total!==null)){
    if(product.currencyCode!=='USD')return product.currencyCode+' pricing cannot be verified against a USD limit.';
    if(product.listPriceCents===null)return 'The price needs to be verified for your budget.';
    if(each!==null && product.listPriceCents>each)return 'Above your per-product limit.';
    if(!owned && total!==null && product.listPriceCents>total)return 'Above your total budget for new products.';
  }
  return 'Check plan size, other prioritized products, overlapping ingredients and total budget.';
}

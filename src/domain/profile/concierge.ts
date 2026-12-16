import { monthlyFocus, signals } from '../recommendations/personalization';
import type { LocalProfile } from './localProfile';
import type { ProductCandidate } from '../recommendations/eligibility';
import { alternativeProductsFor, type BuiltRoutine } from '../recommendations/routineBuilder';

const categories = [
  [/cleanse|wash/i,'cleanse'], [/moisturi|cream|hydrat/i,'hydrate'],
  [/spf|sunscreen/i,'protect'], [/serum|treatment/i,'support'], [/mask|weekly/i,'weekly'],
] as const;

export function explainPlan(input:string, previous:string, profile:LocalProfile,
  products:readonly ProductCandidate[], plan:BuiltRoutine|null):string|undefined {
  if (/pregnan|nursing|diagnos|medicat|prescription|allerg|rash|burning|pain|swelling|eczema|rosacea|is .*safe/i.test(input))
    return 'I cannot assess symptoms or confirm medical safety. Ask a qualified clinician and bring the current product labels.';
  if (/mix|combine|layer|together|interact/i.test(input))
    return 'I can identify some overlapping actives, but cannot clear a combination for use. Ask “Which products overlap?” to check your saved shelf.';
  const cheaper=/cheaper|less expensive|lower cost|save money|alternative/i.test(input);
  const formula=/ingredients|formula|contains/i.test(input);
  if(!cheaper&&!formula&&!/why|recommend|what about|how about/i.test(input))return;
  if(!plan||!profile.lastCheckIn||!profile.routineIntake)
    return 'Complete a check-in and save your preferences so I can explain your matches.';
  const prefix=profile.lastCheckIn.mode==='live'?'':'Fictional sample · ';
  const category=(q:string)=>categories.find(([pattern])=>pattern.test(q))?.[1];
  const slot=category(input)??category(previous);
  const steps=[...plan.am,...plan.pm];
  const named=steps.find(s=>s.product && input.toLowerCase().includes(s.product.productName.toLowerCase()));
  const step=named??steps.find(s=>s.slot===slot&&s.product);
  const item=step?.product;
  if(!item||!step) return prefix+(slot?'No named match for this step in the plan. Check the routine for any exclusions or budget limits.':'Which step do you mean? Try cleanser, moisturizer, serum or sunscreen.');
  const title=prefix+item.brandName+' '+item.productName+'\n';
  if(cheaper){
    const cost=item.listPriceCents;
    if(cost===null)return title+'The current price is unverified, so I cannot compare savings.';
    const options=alternativeProductsFor(profile.lastCheckIn.result,profile.routineIntake,products,plan,
      {kind:'role',role:step.role},{trend:monthlyFocus(profile),ownedIds:profile.shelf?.flatMap(s=>s.productId?[s.productId]:[]),
        decisions:profile.productDecisions??undefined,replacingProductId:item.id,limit:products.length});
    const best=options.filter(o=>!o.inRoutine && o.matchedTags.length>0 && !o.sharedActives.length && o.product.catalogState==='catalog_approved'
      &&o.product.currencyCode===item.currencyCode &&o.product.listPriceCents!==null&&o.product.listPriceCents<cost)
      .sort((a,b)=>a.product.listPriceCents!-b.product.listPriceCents!)[0]?.product;
    return title+(best?best.brandName+' '+best.productName+' costs '+item.currencyCode+' '+(best.listPriceCents!/100).toFixed(2)+'. That saves '+item.currencyCode+' '+((cost-best.listPriceCents!)/100).toFixed(2)+' per listed package. Check sizes before switching.':'No lower verified price fits your current filters in this currency.');
  }
  if(formula)return title+'Recorded ingredients · '+item.ingredients.join(', ')+'. This list may be incomplete. Check your package.';
  const factors=step.matchedTags.map(t=>signals(profile.lastCheckIn!.result,t,item));
  const zones=[...new Set(factors.flatMap(s=>s.zones))];
  const relevant=[...new Set(factors.flatMap(s=>s.ingredient?[s.ingredient]:[]))];
  const tags=step.matchedTags.map(t=>t.replace(/^appearance\./,'').replaceAll('_',' '));
  return title+(zones.length?'Related areas · '+zones.join(', ')+'\n':'')+
    (relevant.length?'Ingredient matches · '+relevant.join(', ')+'\n':'')+step.instruction+'\n'+(tags.length?'Matched observations · '+tags.join(', '):'This is a category or personal choice without a direct photo match.')+
    (profile.shelf?.some(s=>s.productId===item.id)?' Already on your shelf.':'')+' Affiliate payments do not determine this match.';
}

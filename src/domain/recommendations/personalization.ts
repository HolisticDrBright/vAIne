import type { SkinAnalysis } from '../analysis/skinAnalysisSchema';
import type { SkinObservationTag as Tag } from '../analysis/observationTaxonomy';
import type { LocalProfile } from '../profile/localProfile';
import type { ProductCandidate } from './eligibility';

// A local observation may corroborate a structured tag, never create one.
const rules: Record<string,[RegExp,RegExp]> = {
  hydration_look_low: [/dry|dehydrat|flak/i,/glycerin|hyaluron|ceramide|squalane/i],
  visible_redness: [/redness|flushing/i,/panthenol|allantoin|bisabolol/i],
  tone_uneven: [/uneven|discolor/i,/niacinamide|ascorb|azelaic/i],
  texture_irregular: [/rough|texture variation|uneven texture/i,/retinol|lactic acid|glycolic acid/i],
  pore_visibility_high: [/visible pores|pore visibility/i,/salicylic acid|niacinamide/i],
  fine_lines_visible: [/fine lines|creases/i,/retinol|retinal|peptide/i],
  oiliness_visible: [/shine|oily/i,/niacinamide|salicylic acid/i],
  dullness_visible: [/dull/i,/ascorb|niacinamide/i],
  dark_circles_visible: [/dark circles|under.eye shadows/i,/caffeine/i],
  blemishes_visible: [/blemish/i,/salicylic acid/i],
  lip_dryness_visible: [/dry|flak/i,/petrolatum|squalane/i],
  sun_exposure_signs_visible: [/sun spots/i,/zinc oxide|avobenzone/i],
};

export function signals(a:SkinAnalysis, tag:Tag, p:ProductCandidate) {
  const direct=a.observationTags.includes(tag);
  const rule=rules[tag.replace('appearance.','')];
  const zones=direct && rule ? Object.entries(a.facialZones).filter(([,z])=>
    z.confidence>=0.7 && !/\b(no|without|absent|not|none)\b/i.test(z.observation) && rule[0].test(z.observation)
  ).map(([name])=>name.replaceAll('_',' ')) : [];
  const ingredient=rule ? p.ingredients.find(i=>rule[1].test(i)) : undefined;
  return { direct, zones, ingredient, confidence:direct?a.tagConfidence[tag]:undefined };
}

// Bounded tie preferences within evidence-ranked, eligible candidates.
export function relevance(a:SkinAnalysis, tags:readonly Tag[], p:ProductCandidate, trend?:Tag) {
  if(!tags.length) return 1;
  return tags.reduce((sum,t)=>{
    const s=signals(a,t,p);
    const weight=s.direct ? 0.5+1.5*(s.confidence??0.5) : 0.42;
    return sum+weight*(1+(s.zones.length?0.12:0)+(s.ingredient?0.12:0)+(trend===t?0.08:0));
  },0);
}

export function monthlyFocus(profile:LocalProfile):Tag|undefined {
  const check=profile.lastCheckIn;
  if(check?.mode!=='live' || check.qualityDecision!=='accepted') return;
  const recent=profile.readings?.filter(r=>r.model===check.modelVersion && r.prompt===check.promptVersion &&
    Date.parse(r.at)<=Date.parse(check.completedAtIso) && Date.parse(check.completedAtIso)-Date.parse(r.at)<=31*86400000);
  const prior=recent?.[recent.length-1];
  if(!prior || Date.parse(check.completedAtIso)-Date.parse(prior.at)<7*86400000) return;
  const fields = { hydrationLook:'appearance.hydration_look_low',textureLook:'appearance.texture_irregular',
    toneEvennessLook:'appearance.tone_uneven',radianceLook:'appearance.dullness_visible' } as const;
  let focus:Tag|undefined, largest=4;
  for(const k of Object.keys(fields) as (keyof typeof fields)[]) {
    const drop=prior.scores[k]-check.result.appearanceScores[k];
    if(drop>largest && check.result.observationTags.includes(fields[k])) {focus=fields[k];largest=drop;}
  }
  return focus;
}

export function pairingRisk(a:ProductCandidate,b:ProductCandidate) {
  if(a.id===b.id) return false;
  const active=(p:ProductCandidate)=>p.ingredients.join(' ');
  const ret=/\b(retinol|retinal|retinaldehyde|tretinoin|adapalene)\b/i;
  const acid=/\b(glycolic|lactic|mandelic|salicylic) acid\b/i;
  return (ret.test(active(a)) && acid.test(active(b))) || (acid.test(active(a)) && ret.test(active(b)));
}

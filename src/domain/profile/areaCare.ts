import type { LocalProfile } from './localProfile';
import { toDateKey } from './planStreak';
import { techniqueLibrary } from '../../data/techniqueLibrary';
import { evaluateTechniqueEligibility, techniqueReasonCopy } from '../techniques/techniqueEligibility';
import { buildTechniqueSafetyProfile, techniqueQuestionsAnswered, buildSafetyProfile, namedProductsHiddenFor, budgetMaximumCents } from '../recommendations/routineBuilder';
import { evaluateProductEligibility } from '../recommendations/eligibility';
import { assessConsumerVisibility, type CatalogEntry, isPriceStale } from '../catalog/catalogEntry';
import { toProductCandidate } from '../catalog/catalogAdapter';

export const areas = ['Neck & chest','Body','Eyes','Lips','Sun care','Devices'] as const;
export type Area = typeof areas[number];
export type Period = 'AM'|'PM';
type Steps = Record<Period,readonly string[]>;
const protection='Protect exposed skin with broad-spectrum SPF 30 or higher. Follow the package directions and cover up.';
const basics:Record<Exclude<Area,'Devices'>,Steps>={
  'Neck & chest':{
    AM:['Cleanse gently and pat dry.','Use a moisturizer labeled for your neck. Check chest use separately.',protection],
    PM:['Remove sunscreen and rinse gently.','Use a familiar moisturizer on the areas its label covers. Skip face-only treatment products.']},
  Body:{
    AM:['After bathing, pat dry and moisturize while skin is slightly damp.',protection],
    PM:['Rinse off sweat and sunscreen.','Moisturize dry areas such as elbows and knees. Avoid scrubbing irritated skin.']},
  Eyes:{
    AM:['Wash hands and gently cleanse around closed eyes.','Use only eye-area products as directed. Keep them out of the eyes.','Wear sunglasses with UV protection outdoors.'],
    PM:['Remove makeup without rubbing.','If using eye care, apply it according to its label. Keep facial exfoliants away from the eye area.']},
  Lips:{
    AM:['Use a lip balm labeled broad-spectrum SPF 30 or higher.','Reapply as directed, especially after eating or drinking.'],
    PM:['Remove lip color gently.','Use a familiar bland, fragrance-free lip balm. Skip scrubs if lips are cracked.']},
  'Sun care':{
    AM:['Choose a broad-spectrum sunscreen with SPF 30 or higher. Choose water resistance for swimming or sweating.',
      'Apply according to the label before going outdoors. Include ears, hairline, neck and exposed hands.',
      'Reapply at least every two hours outdoors and after swimming, sweating or towel drying as directed.'],
    PM:['Remove sunscreen gently.','Moisturize and check for irritation. Do not use an exfoliant on sunburned skin.']},
};
export function stepsForArea(area:Exclude<Area,'Devices'>,period:Period,outdoor:boolean) {
  const steps=basics[area][period];
  return outdoor && period==='AM' && ['Body','Neck & chest','Sun care'].includes(area)
    ? [...steps,'Check the water-resistance interval on the package. Pack sunscreen, protective clothing and a hat.']:steps;
}
export function toggleArea(p:LocalProfile,at:string,key:string):LocalProfile{
  const day=toDateKey(new Date(at));
  const list=p.areaChecks?.day===day?p.areaChecks.done:[];
  const done=list.includes(key)?list.filter(k=>k!==key):[...list,key];
  return {...p,updatedAtIso:at,areaChecks:done.length?{day,done}:undefined};
}

export function deviceGuide(profile:LocalProfile, tool:'microcurrent_device'|'red_light_device') {
  const t=techniqueLibrary.find(x=>x.requiredTool===tool);
  const intake=profile.routineIntake;
  if(!t || t.reviewStatus!=='practitioner_approved'|| !intake || !techniqueQuestionsAnswered(intake))
    return {pause:'Complete the device safety questions before a session.'};
  if(!intake.toolsOwned.includes(tool)) return {pause:'Select this tool in your preferences only if you own it.'};
  const check=profile.lastCheckIn;
  const safety=buildTechniqueSafetyProfile(intake,check?.mode==='live'?check.result:null);
  const result=evaluateTechniqueEligibility(t,safety,[]);
  if(result.reasons.length)return {pause:result.reasons.map(techniqueReasonCopy).join(' ')};
  if(safety.activeInfection||safety.sunburn||safety.recentProcedure||safety.recentInjectables||
     safety.pregnantOrTrying||safety.nursing||safety.activeBreakouts)
    return {pause:'Session paused by your safety answers. Review your device manual and ask a qualified professional.'};
  return {technique:t};
}

const neck=['alitura-the-pearl-cleanser','alitura-the-moisturizer','alitura-the-night-cream'];
export function areaOptions(area:Area,period:Period,outdoor:boolean,profile:LocalProfile,rows:CatalogEntry[],now:string){
  const intake=profile.routineIntake;
  if(!intake || namedProductsHiddenFor(intake) || intake.recentProcedure!=='no' ||
    profile.lastCheckIn?.result.professionalReview.recommended || area==='Devices'||area==='Lips')return [];
  if(intake.facialSkinRightNow && intake.facialSkinRightNow!=='none' && area!=='Body')return [];
  const safety=buildSafetyProfile(intake);
  const cap=budgetMaximumCents[intake.budgetPreference], total=budgetMaximumCents[intake.totalBudget??'no_limit'];
  return rows.filter(row=>{
    if(row.catalogState!=='catalog_approved'||assessConsumerVisibility(row,now).length||
       profile.productDecisions?.notForMe.includes(row.productId))return false;
    const id=row.productId;
    const bodySpf=id==='oneskin-os-01-body-spf'||id==='badger-sport-spf-40';
    const faceSpf=row.routineSlot==='protect';
    if(area==='Sun care'||bodySpf||faceSpf){
      if(period!=='AM'||!(bodySpf||faceSpf))return false;
      if(area==='Body'?!bodySpf:area!=='Sun care')return false;
      if(outdoor&&!bodySpf)return false;
    } else if(area==='Neck & chest'){
      if(!neck.includes(id)&&id!=='young-goose-youth-firming-neck-and-chest')return false;
      if(period==='PM'&&id==='alitura-the-moisturizer'||period==='AM'&&id==='alitura-the-night-cream')return false;
    } else if(area==='Eyes'){
      if(id!=='vitali-advanced-eye-and-lash-formula')return false;
    } else if(area==='Body'){
      if(row.productKind!=='body'||/neck|chest|spf/i.test(row.productName))return false;
    } else return false;
    if(isPriceStale(row,now)||row.approximatePriceCents===null)return false;
    const owned=profile.shelf?.some(s=>s.productId===id);
    if((cap!==null||(!owned&&total!==null))&&row.currencyCode!=='USD')return false;
    if(cap!==null&&row.approximatePriceCents>cap||!owned&&total!==null&&row.approximatePriceCents>total)return false;
    // Project an area product through the shared filters without adding it to the face catalog.
    const candidate=toProductCandidate({...row,routineSlot:row.routineSlot??(bodySpf?'protect':'hydrate')},now);
    return !!candidate&&evaluateProductEligibility(candidate,safety,[]).eligible;
  }).sort((a,b)=>a.approximatePriceCents!-b.approximatePriceCents!);
}

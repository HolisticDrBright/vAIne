import {test,expect} from 'vitest';
import {directory,careAreas} from '../directory';
import {consumerCatalogEntries} from '../consumerCatalog';
import {queue,approvedAddition,expandedIds} from '../reviewQueue';
import {syntheticSkinAnalysis as photo} from '../syntheticAnalysis';
import {catalogEntrySchema} from '../../domain/catalog/catalogEntry';
import {resolveRoutineCatalog} from '../../domain/catalog/catalogResolver';
import {emptyLocalProfile} from '../../domain/profile/localProfile';
import {relevance,signals,pairingRisk,monthlyFocus} from '../../domain/recommendations/personalization';
import {alternativeProductsFor,buildSyntheticRoutine, type RoutineSafetyIntake} from '../../domain/recommendations/routineBuilder';

const now='2026-12-15T22:00:00.000Z';
const intake:RoutineSafetyIntake={budgetPreference:'no_limit',sensitivityPreference:'standard',
  pregnancyOrNursing:'no',recentProcedure:'no',knownAllergyOrReaction:'no',currentStrongActives:'no',
  avoidFragrance:false,routineProductCount:4};
const rows=consumerCatalogEntries.map(r=>catalogEntrySchema.parse(r));

const pool=resolveRoutineCatalog(rows,[],now).products;
test('directory includes each record exactly once without exposing purchase links in the view',()=>{
  expect(new Set(directory(now).map(r=>r.row.productId)).size).toBe(rows.length);
  expect(directory(now,'zinc oxide').length).toBeGreaterThan(0);
  expect(directory(now,'','On hold').length).toBeGreaterThan(0);
  expect(directory(now,'','Routine').every(r=>r.row.catalogState==='catalog_approved')).toBe(true);
});
test('owner-approved US products can be matched under exact identity and price constraints',()=>{
  expect(pool.filter(p=>queue.some(q=>q.id===p.id))).toHaveLength(3);
  for(const item of queue){
    const row=rows.find(r=>r.productId===item.id)!;
    expect(row.affiliate).toBeNull();
    expect(row.approximatePriceCents).toBe(item.price);
    expect(approvedAddition({...row,productName:'Different formula'})).toBeNull();
  }
  const sunscreen=(answers:RoutineSafetyIntake)=>buildSyntheticRoutine(photo,answers,pool).am.find(s=>s.slot==='protect')?.product;
  expect(sunscreen(intake)?.id).toBe('hero-force-shield-spf-30');
  expect(sunscreen({...intake,budgetPreference:'up_to_50'})?.id).toBe('hero-force-shield-spf-30');
  expect(sunscreen({...intake,avoidIngredients:['zinc oxide']})).toBeNull();
  expect(sunscreen({...intake,pregnancyOrNursing:'yes'})).toBeNull();
});
test('confidence, corroborating zones and monthly history affect only matching signals',()=>{
  const tag='appearance.hydration_look_low';
  const item={...pool[0],ingredients:['Glycerin']};
  const weak={...photo,tagConfidence:{[tag]:0.1}};
  const strong={...photo,facialZones:{...photo.facialZones,cheeks:{observation:'Dry patches',confidence:0.9,appearanceScore:66}}};
  expect(relevance(strong,[tag],item)).toBeGreaterThan(relevance(weak,[tag],item));
  expect(signals(strong,tag,item).zones).toContain('cheeks');
  expect(signals(strong,tag,item).ingredient).toBe('Glycerin');
  expect(signals({...strong,observationTags:[]},tag,item).zones).toEqual([]);
  expect(monthlyFocus(emptyLocalProfile)).toBeUndefined();
  expect(relevance(strong,[tag],item,tag)).toBeGreaterThan(relevance(strong,[tag],item));
});
test('retinoid and exfoliating acid pair is held across products',()=>{
  const acid={...pool[0],ingredients:['Lactic acid']};
  const ret={...pool[1],ingredients:['Retinol']};
  expect(pairingRisk(acid,ret)).toBe(true);
  expect(pairingRisk(ret,acid)).toBe(true);
  expect(pairingRisk(ret,{...acid,ingredients:['Citric acid']})).toBe(false);
});

test('month-over-month preference requires comparable history and a current finding',()=>{
  const profile={...emptyLocalProfile, lastCheckIn:{mode:'live' as const,analysisId:'a',providerId:'vision',
    modelVersion:'v',promptVersion:'p',schemaVersion:'1',requestedAtIso:now,completedAtIso:now,captures:[],
    qualityDecision:'accepted' as const,result:photo},
    readings:[{at:'2026-11-24T22:00:00.000Z',model:'v',prompt:'p',scores:{...photo.appearanceScores,hydrationLook:94}}]};
  expect(monthlyFocus(profile)).toBe('appearance.hydration_look_low');
  expect(monthlyFocus({...profile,readings:[{...profile.readings[0],model:'older'}]})).toBeUndefined();
  expect(monthlyFocus({...profile,readings:[{...profile.readings[0],at:now}]})).toBeUndefined();
});

test('a reported reaction overrides priorities in both routine periods and shopping picks',()=>{
  const result=buildSyntheticRoutine(photo,intake,pool);
  const id=result.am.find(s=>s.product)!.product!.id;
  const revised=buildSyntheticRoutine(photo,intake,pool,{decisions:{notForMe:[id],inProtocol:[]}});
  expect([...revised.am,...revised.pm,...revised.interestPicks].some(s=>s.product?.id===id)).toBe(false);
});

test('the mist can appear as a toner but still respects fragrance exclusions',()=>{
  const id='inbluem-native-hydrosoul-cleansing-and-toning-mist';
  const options=(avoidFragrance:boolean)=>alternativeProductsFor(photo,{...intake,avoidFragrance},pool,
    {am:[],pm:[]},{kind:'role',role:'toner'}).map(x=>x.product.id);
  expect(options(false)).toContain(id);
  expect(options(true)).not.toContain(id);
});

test('each reviewed facial item can be prioritized without a photo tag, without lifting exclusions',()=>{
  const neutral={...photo,observationTags:[],routineGoals:[],tagConfidence:{}};
  const catalog=resolveRoutineCatalog(rows,[],now).products.filter(p=>p.catalogState==='catalog_approved');
  expect(catalog).toHaveLength(44);
  for(const item of catalog) {
    const plan=buildSyntheticRoutine(neutral,intake,catalog,{decisions:{inProtocol:[item.id],notForMe:[]}});
    expect([...plan.am,...plan.pm].some(step=>step.product?.id===item.id),item.id).toBe(true);
  }
  const ordinary=queue[1].id;
  const hidden=buildSyntheticRoutine(neutral,{...intake,avoidIngredients:['niacinamide']},catalog,
    {decisions:{inProtocol:[ordinary],notForMe:[]}});
  expect([...hidden.am,...hidden.pm].some(step=>step.product?.id===ordinary)).toBe(false);
  const basic=buildSyntheticRoutine(neutral,intake,catalog);
  expect(basic.am.find(s=>s.slot==='protect')?.product?.id).toBe('hero-force-shield-spf-30');
  expect([...basic.am,...basic.pm].some(s=>s.slot==='support' && s.product)).toBe(false);
});

test('all reviewed additions have pinned formulas, one-time USD prices and ordinary destinations',()=>{
  expect(expandedIds).toHaveLength(17);
  for(const id of expandedIds) {
    const row=rows.find(r=>r.productId===id)!;
    expect(row.catalogState).toBe('catalog_approved');
    expect(row.affiliate).toBeNull();
    expect(row.nonAffiliateFallbackUrl).toMatch(/^https:/);
    expect(row.currencyCode).toBe('USD');
    expect(row.approximatePriceCents).toBeGreaterThan(0);
    expect(row.keyIngredients.length).toBeGreaterThan(4);
    expect(approvedAddition({...row,active:false})).toBeNull();
    const plan=buildSyntheticRoutine(photo,intake,pool,{decisions:{inProtocol:[id],notForMe:[]}});
    if(/retinal|retinol|bha-liquid/.test(id)){
      expect(plan.am.some(s=>s.product?.id===id)).toBe(false);
      expect(plan.pm.some(s=>s.product?.id===id)).toBe(true);
    }
  }
});
test('specialty filters have results and every hold has a specific reason',()=>{
  for(const area of careAreas)expect(directory(now,'','All',area).length,area).toBeGreaterThan(0);
  const held=directory(now).filter(r=>r.group==='Research'||r.group==='On hold');
  expect(held).toHaveLength(58);
  expect(held.every(r=>!r.reason.includes('review is incomplete')&&!r.reason.includes('requirements are unmet'))).toBe(true);
  expect(directory(now,'','Routine','Devices')).toHaveLength(0);
});
test('the new budget brackets respect both individual and cumulative caps',()=>{
  for(const [budget,cents] of [['up_to_150',15000],['up_to_250',25000],['up_to_500',50000]] as const){
    const plan=buildSyntheticRoutine(photo,{...intake,totalBudget:budget,budgetPreference:budget,routineProductCount:8},pool);
    const unique=new Map([...plan.am,...plan.pm,...plan.interestPicks].flatMap(s=>s.product?[[s.product.id,s.product.listPriceCents!] as const]:[]));
    expect(unique.size).toBeGreaterThan(0);
    expect([...unique.values()].reduce((a,b)=>a+b,0)).toBeLessThanOrEqual(cents);
  }
});

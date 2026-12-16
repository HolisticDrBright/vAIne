import { expect, test } from 'vitest';
import { emptyLocalProfile, routineSafetyIntakeSchema, parseLocalProfile, withLastCheckIn } from '../localProfile';
import { explainLabel, review, saveReading, tier } from '../studio';
import { consumerCatalogEntries } from '../../../data/consumerCatalog';
import { approvedPrototypeCatalog } from '../../../data/prototypeCatalog';
import { syntheticSkinAnalysis } from '../../../data/syntheticAnalysis';
import { resolveRoutineCatalog } from '../../catalog/catalogResolver';
import { type RoutineSafetyIntake } from '../../recommendations/routineBuilder';

const now='2026-12-15T12:00:00.000Z';
const intake:RoutineSafetyIntake={sensitivityPreference:'standard', pregnancyOrNursing:'no', recentProcedure:'no', knownAllergyOrReaction:'no', currentStrongActives:'no',avoidFragrance:false,budgetPreference:'up_to_50',routineProductCount:4};
const products=resolveRoutineCatalog(consumerCatalogEntries,approvedPrototypeCatalog,now).products;

const profile={...emptyLocalProfile,routineIntake:routineSafetyIntakeSchema.parse(intake),lastCheckIn:{analysisId:'demo',mode:'live' as const,providerId:'demo',modelVersion:'1',promptVersion:'1',schemaVersion:'1',requestedAtIso:now,completedAtIso:now,captures:[],qualityDecision:'accepted' as const,result:syntheticSkinAnalysis}};

test('only explicitly saved, accepted live readings survive a round trip',()=>{
  expect(saveReading({...profile,lastCheckIn:{...profile.lastCheckIn,mode:'synthetic_demo'}},now).readings).toBeUndefined();
  expect(saveReading({...profile,lastCheckIn:{...profile.lastCheckIn,qualityDecision:'retake_requested'}},now).readings).toBeUndefined();
  const one=saveReading(profile,now);
  expect(parseLocalProfile(saveReading(one,now))?.readings).toHaveLength(1);
  expect(withLastCheckIn(one,null,now).readings).toBeUndefined();
  expect(JSON.stringify(one.readings)).not.toContain('captures');
});
test('monthly changes require different days with comparable versions',()=>{
  const one=saveReading(profile,now);
  const check={...profile.lastCheckIn,completedAtIso:'2026-12-21T12:00:00.000Z',result:{...syntheticSkinAnalysis,
    appearanceScores:{...syntheticSkinAnalysis.appearanceScores,overall:85}}};
  const two=saveReading({...one,lastCheckIn:check,planLog:{completedDays:['2026-12-09','2026-08-31']}},now);
  expect(review(two,'2026-12').changes[0].change).toBe(4);
  expect(review(two,'2026-12').days).toBe(1);
  expect(review(two,'2026-08').changes).toEqual([]);
  expect(review(saveReading({...one,lastCheckIn:{...check,modelVersion:'2'}},now),'2026-12').changes).toEqual([]);
});
test('price tiers retain personal limits and count owned packages once',()=>{
  expect(tier({...profile,routineIntake:{...profile.routineIntake,budgetPreference:'no_limit'}},products,true)!.count).toBeGreaterThan(0);
  expect(tier(profile,products,true)?.count).toBe(0);
  expect(tier(profile,products,false)!.count).toBeGreaterThan(0);
  const owned=products.map(p=>({name:p.productName,slot:'cleanse' as const,productId:p.id}));
  expect(tier({...profile,shelf:owned},products,false)?.total).toBe(0);
  const blocked=products.map(p=>({...p,ingredients:['lanolin']}));
  expect(tier({...profile,routineIntake:{...profile.routineIntake,avoidIngredients:['lanolin']}},blocked,false)?.count).toBe(0);
});
test('ingredient notes check overlaps across products without clearing unknowns',()=>{
  expect(explainLabel('Retinol, glycerin','Glycolic acid')[0]).toContain('irritation');
  expect(explainLabel('water')).toEqual([]);
  expect(explainLabel('sodium hyaluronate')[0]).toContain('Humectants');
});

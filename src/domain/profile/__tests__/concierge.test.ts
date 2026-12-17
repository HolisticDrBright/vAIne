import {expect,test} from 'vitest';
import {explainPlan} from '../concierge';
import {emptyLocalProfile,routineSafetyIntakeSchema} from '../localProfile';
test('safety and combination questions take precedence over shopping',()=>{
 const ask=(q:string)=>explainPlan(q,'cheaper cleanser',emptyLocalProfile,[],null);
 expect(ask('is this safe in pregnancy?')).toContain('clinician');
 expect(ask('can I combine two serums?')).toContain('cannot clear');
 expect(ask('why this moisturizer?')).toContain('check-in');
 expect(ask('tonight')).toBeUndefined();
});

import { consumerCatalogEntries } from '../../../data/consumerCatalog';
import { approvedPrototypeCatalog } from '../../../data/prototypeCatalog';
import { syntheticSkinAnalysis } from '../../../data/syntheticAnalysis';
import { resolveRoutineCatalog } from '../../catalog/catalogResolver';
import { buildSyntheticRoutine, type RoutineSafetyIntake } from '../../recommendations/routineBuilder';

test('explains the actual cleanser and labels demo answers',()=>{
const now='2026-09-05T12:00:00.000Z';
const intake:RoutineSafetyIntake={sensitivityPreference:'standard', pregnancyOrNursing:'no', recentProcedure:'no', knownAllergyOrReaction:'no', currentStrongActives:'no',avoidFragrance:false,budgetPreference:'up_to_50',routineProductCount:4};
const products=resolveRoutineCatalog(consumerCatalogEntries,approvedPrototypeCatalog,now).products;
const plan=buildSyntheticRoutine(syntheticSkinAnalysis,intake,products);
const profile={...emptyLocalProfile,routineIntake:routineSafetyIntakeSchema.parse(intake),lastCheckIn:{analysisId:'demo',mode:'synthetic_demo' as const,providerId:'demo',modelVersion:'1',promptVersion:'1',schemaVersion:'1',requestedAtIso:now,completedAtIso:now,captures:[],qualityDecision:'accepted' as const,result:syntheticSkinAnalysis}};
const ask=(q:string)=>explainPlan(q,'why this cleanser?',profile,products,plan);
expect(ask('why this cleanser?')).toContain(plan.am.find(s=>s.slot==='cleanse')!.product!.productName);
expect(ask('ingredients?')).toContain('Fictional sample');
expect(ask('cheaper?')).toContain('Fictional sample');
});

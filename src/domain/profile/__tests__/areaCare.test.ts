import {expect,test} from 'vitest';
import {areaOptions,deviceGuide,stepsForArea,toggleArea} from '../areaCare';
import {emptyLocalProfile,parseLocalProfile,routineSafetyIntakeSchema} from '../localProfile';
import {consumerCatalogEntries} from '../../../data/consumerCatalog';
import suns from '../../../data/sunReview.json';
import {sunOption} from '../../../data/sunOptions';
import {catalogEntrySchema} from '../../catalog/catalogEntry';
import {resolveRoutineCatalog} from '../../catalog/catalogResolver';
const now='2026-12-15T12:00:00.000Z';
const intake=routineSafetyIntakeSchema.parse({budgetPreference:'no_limit',sensitivityPreference:'standard',
  pregnancyOrNursing:'no',recentProcedure:'no',knownAllergyOrReaction:'no',currentStrongActives:'no',
  avoidFragrance:false,routineProductCount:4,implantedDevice:'no',lightSensitisingMedication:'no',
  activeBreakouts:'no',recentInjectables:'no',fragileSkinOrBloodThinners:'no',seizureOrHeartCondition:'no',
  rosaceaOrBrokenCapillaries:'no',facialSkinRightNow:'none',toolsOwned:['microcurrent_device','red_light_device']});
const profile={...emptyLocalProfile,routineIntake:intake};
const rows=consumerCatalogEntries.map(r=>catalogEntrySchema.parse(r));
test('area choices stay in the intended area and respect preferences',()=>{
  const neck=areaOptions('Neck & chest','AM',false,profile,rows,now);
  expect(neck.some(r=>r.productId==='alitura-the-moisturizer')).toBe(true);
  expect(neck.some(r=>r.productId==='alitura-the-night-cream')).toBe(false);
  expect(areaOptions('Neck & chest','PM',false,profile,rows,now).some(r=>r.productId==='alitura-the-night-cream')).toBe(true);
  const body=areaOptions('Body','PM',false,profile,rows,now);
  expect(body.length).toBeGreaterThan(0);
  expect(body.every(r=>r.productKind==='body' && !/spf/i.test(r.productName))).toBe(true);
  expect(areaOptions('Eyes','PM',false,profile,rows,now).map(r=>r.productId)).toEqual(['vitali-advanced-eye-and-lash-formula']);
  expect(areaOptions('Lips','AM',false,profile,rows,now)).toEqual([]);
  expect(areaOptions('Body','PM',false,{...profile,routineIntake:{...intake,avoidFragrance:true}},rows,now)).toEqual([]);
  expect(areaOptions('Body','PM',false,{...profile,routineIntake:{...intake,totalBudget:'up_to_25'}},rows,now)).toEqual([]);
});
test('body SPF never enters a facial plan, outdoor mode filters water resistance',()=>{
  const sample=rows.filter(row=>suns.some(s=>s.id===row.productId));
  expect(sample).toHaveLength(3);
  expect(sample.every(row=>row.active && row.affiliate===null)).toBe(true);
  expect(areaOptions('Body','AM',false,profile,sample,now).map(r=>r.brand)).toEqual(['Badger','OneSkin']);
  expect(resolveRoutineCatalog(sample,[],now).products.map(p=>p.id)).toEqual(['hero-force-shield-spf-30']);
  expect(areaOptions('Sun care','AM',true,profile,sample,now).map(r=>r.brand)).toEqual(['Badger','OneSkin']);
  expect(areaOptions('Sun care','PM',false,profile,sample,now)).toEqual([]);
  expect(areaOptions('Sun care','AM',false,{...profile,routineIntake:{...intake,avoidIngredients:['zinc oxide']}},sample,now)).toEqual([]);
  expect(areaOptions('Body','AM',false,profile,suns.map(s=>sunOption(s,false)),now)).toEqual([]);
  expect(stepsForArea('Body','AM',true).length).toBe(stepsForArea('Body','AM',false).length+1);
});
test('device sessions require complete answers, tool ownership and matching safety checks',()=>{
  expect(deviceGuide(emptyLocalProfile,'red_light_device').pause).toBeTruthy();
  expect(deviceGuide(profile,'red_light_device').technique).toBeDefined();
  expect(deviceGuide(profile,'microcurrent_device').technique).toBeDefined();
  expect(deviceGuide({...profile,routineIntake:{...intake,implantedDevice:'yes'}},'microcurrent_device').pause).toBeTruthy();
  expect(deviceGuide({...profile,routineIntake:{...intake,lightSensitisingMedication:'yes'}},'red_light_device').pause).toBeTruthy();
  expect(deviceGuide({...profile,routineIntake:{...intake,toolsOwned:[]}},'microcurrent_device').pause).toBeTruthy();
});
test('area checkmarks are local, reversible and reset each day',()=>{
  const once=toggleArea(profile,now,'care-1-am-0');
  expect(parseLocalProfile(once)?.areaChecks?.done).toEqual(['care-1-am-0']);
  expect(toggleArea(once,now,'care-1-am-0').areaChecks).toBeUndefined();
  expect(toggleArea(once,'2026-12-16T12:00:00.000Z','care-2-pm-1').areaChecks?.done).toEqual(['care-2-pm-1']);
});

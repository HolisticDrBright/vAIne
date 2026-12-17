import assert from 'node:assert/strict';
import {filterLiveObservations,qualityRetake} from '../../src/domain/analysis/qualityPolicy.ts';
const sample={observationTags:['appearance.visible_redness','appearance.fine_lines_visible','referral.consider_professional_review'],tagConfidence:{'appearance.visible_redness':.3,'appearance.fine_lines_visible':.8},facialZones:{chin:{confidence:.4},cheeks:{confidence:.9}},routineGoals:['support_comfort'],visibleTendencies:[],limitations:[],professionalReview:{recommended:true},imageQuality:{issues:[]}};
const clean=filterLiveObservations(sample);
assert.deepEqual(clean.observationTags,sample.observationTags.slice(1));
assert.deepEqual(Object.keys(clean.facialZones),['cheeks']);
assert.equal(clean.professionalReview.recommended,true);
assert.deepEqual(clean.routineGoals,[]);
assert.equal(qualityRetake(sample),null);
for(const issue of ['blurred','too_dark','too_bright','face_partly_hidden','exposure_hides_skin_detail','possible_photo_of_screen','inconsistent_angle','heavy_makeup_or_filter','face_not_centered'])
 assert.ok(qualityRetake({...sample,imageQuality:{usable:true,issues:[issue]}}));
console.log('Observation and retake checks passed');

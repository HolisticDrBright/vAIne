import { expect, test } from 'vitest';
import { canProcessCheckIn } from '../checkInConsent';
const live = {analysis:true, temporaryDeviceStorage:true, analysisMode:'live'} as const;
test('live requires consent for live processing and three captures', () => {
  expect(canProcessCheckIn('live',live,3)).toBe(true);
  for (const consent of [null,{...live,analysis:false},{...live,temporaryDeviceStorage:false},
    {...live,analysisMode:'synthetic_demo' as const}]) expect(canProcessCheckIn('live',consent,3)).toBe(false);
  for(const count of [0,1,2,4]) expect(canProcessCheckIn('live',live,count)).toBe(false);
});
test('guest samples do not require photos and a live session cannot silently become a demo',()=>{
  expect(canProcessCheckIn('synthetic_demo',null,0)).toBe(true);
  expect(canProcessCheckIn('synthetic_demo',live,3)).toBe(false);
});

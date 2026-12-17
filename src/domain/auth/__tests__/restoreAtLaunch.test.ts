import {afterEach,expect,test,vi} from 'vitest';
import {restoreAtLaunch} from '../restoreAtLaunch';
import type {SessionRestoreOutcome} from '../authService';

afterEach(()=>{vi.useRealTimers()});

test('opens signed-in and signed-out sessions without waiting for the deadline',async()=>{
  vi.useFakeTimers();
  for(const result of [{kind:'no_session'},{kind:'signed_in',account:{userId:'example'}}] as const){
    expect(await restoreAtLaunch({restoreSession:async()=>result})).toEqual(result);
    expect(vi.getTimerCount()).toBe(0);
  }
});

test('slow restores fall back to guest mode and cannot replace it later',async()=>{
  vi.useFakeTimers();
  let complete!:(result:SessionRestoreOutcome)=>void;
  const result=restoreAtLaunch({restoreSession:()=>new Promise(resolve=>{complete=resolve})});
  await vi.advanceTimersByTimeAsync(5000);
  expect(await result).toMatchObject({kind:'failed'});
  complete({kind:'signed_in',account:{userId:'late'}});
  expect(await result).toMatchObject({kind:'failed'});
});

test('handles both synchronous and asynchronous storage errors',async()=>{
  for(const restoreSession of [()=>{throw Error('private')},async()=>{throw Error('private')}]){
    const outcome=await restoreAtLaunch({restoreSession});
    expect(outcome.kind).toBe('failed');
    expect(JSON.stringify(outcome)).not.toContain('private');
  }
});

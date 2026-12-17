import {runPilot,concerns,readScores} from './perfect-pilot.mjs';
import assert from 'node:assert/strict';
const rows=concerns.map(type=>({type,raw_score:34.5,ui_score:77,mask_urls:['private']}));
const requests=[];
const args={front:{angle:'front',bytes:new Uint8Array([255,216,255,217]),width:1080,height:1440,metadataRemoved:true},consent:'perfect-front-v1',key:'stub',reserve:async cost=>cost===12,pause:async()=>{}};
function mock(host='yce-us.s3-accelerate.amazonaws.com',end={task_status:'success',results:{output:rows}}){
 const replies=[{files:[{file_id:'stub',requests:[{method:'PUT',url:'https://'+host+'/upload'}]}]},null,{task_id:'stub'},{task_status:'running'},end];
 return async(url,opts)=>{requests.push([url,opts]);const data=replies.shift();return {ok:true,json:async()=>({status:200,data})}};
}
const result=await runPilot({...args,transport:mock()});
assert.deepEqual(result.scores,Object.fromEntries(concerns.map(c=>[c,34.5])));
assert.equal(requests.length,5);
assert.equal(requests[1][1].headers.Authorization,undefined);
assert.deepEqual(JSON.parse(requests[2][1].body).dst_actions,concerns);
assert.equal(requests.filter(([,o])=>o.body instanceof Uint8Array).length,1);
for(const change of [{consent:''},{front:{...args.front,angle:'left'}},{reserve:async()=>false},{front:{...args.front,metadataRemoved:false}}])
  await assert.rejects(runPilot({...args,transport:mock(),...change}));
assert.equal(requests.length,5);
await assert.rejects(runPilot({...args,transport:mock('untrusted.example')}));
assert.equal(requests.length,6);
for(const bad of [rows.slice(1),[...rows,rows[0]],rows.map(r=>({...r,raw_score:101})),rows.map(r=>({...r,raw_score:null}))])
  assert.throws(()=>readScores(bad));
assert.ok((await runPilot({...args,transport:mock(undefined,{task_status:'error',error_code:'error_lighting_dark'})})).retake);
console.log('Offline Perfect adapter checks passed');

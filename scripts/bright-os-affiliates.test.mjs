import {test,expect} from 'vitest';
import {publish} from './bright-os-affiliates.mjs';
test('does not change another brand or create a missing one',async()=>{
 const request=async()=>Response.json({brands:[{name:'Different'}]});
 await expect(publish({token:'demo',request})).rejects.toThrow('exactly one');
});
test('preserves unrelated metrics and refuses duplicate months',async()=>{
 let brand={id:'1',name:'vAIne',metrics:{other:1}};
 const request=async(_,options)=>{
 if(!options.body)return Response.json({brands:[brand]});
 const patch=JSON.parse(options.body);
 expect(Object.keys(patch)).toEqual(['id','metrics']);
 brand={...brand,...patch};
 return Response.json({brand});
 };
 const input={request,token:'demo',apply:true,period:'2026-12',report:{contributionUSD:5}};
 await expect(publish(input)).resolves.toContain('Verified');
 expect(brand.metrics.other).toBe(1);
 await expect(publish(input)).rejects.toThrow('already recorded');
});

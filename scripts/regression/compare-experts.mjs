/** Offline, matched cases only. Input has ratings, no images or user identifiers.
 * Scores must use the same rubric (1-100, higher means less visible concern).
 * Labels and evaluation strata must be assigned independently of model output.
 */
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const valid=x=>Number.isFinite(x)&&x>=1&&x<=100;
const mean=x=>x.length?Number((x.reduce((a,b)=>a+b,0)/x.length).toFixed(2)):null;
export function compare(rows){
 if(!Array.isArray(rows)||!rows.length) throw Error('Need matched ratings');
 const groups=new Map();
 for(const r of rows){
  if(!/^[A-Za-z0-9_-]{1,32}$/.test(r.stratum)|| !/^[a-z_]{1,24}$/.test(r.metric)||typeof r.usable!=='boolean'||(r.usable&&!valid(r.expert))) throw Error('Invalid reference');
  const key=r.metric+' / '+r.stratum;
  if(!groups.has(key)) groups.set(key,{current:[],perfect:[]});
  for(const provider of ['current','perfect']){
   const pair=r[provider];
   if(!Array.isArray(pair)||pair.length!==2||!pair.every(x=>x===null||valid(x))) throw Error('Expected two matched attempts per provider');
   groups.get(key)[provider].push({...r,pair});
  }
 }
 const report=[];
 for(const [group,providers] of groups){
  for(const [provider,cases] of Object.entries(providers)){
   const good=cases.filter(x=>x.usable),bad=cases.filter(x=>!x.usable);
   const accepted=good.filter(x=>x.pair[0]!==null);
   const repeats=accepted.filter(x=>x.pair[1]!==null);
   const matched=good.filter(x=>x.current[0]!==null&&x.perfect[0]!==null);
   report.push({group,provider,usable:good.length,accepted:accepted.length,matched:matched.length,
     matchedMeanAbsoluteError:mean(matched.map(x=>Math.abs(x.pair[0]-x.expert))),
     repeats:repeats.length,meanRepeatDrift:mean(repeats.map(x=>Math.abs(x.pair[0]-x.pair[1]))),
     unusable:bad.length,incorrectlyAccepted:bad.filter(x=>x.pair[0]!==null).length});
  }
 }
 return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
 console.table(compare(JSON.parse(readFileSync(process.argv[2],'utf8'))));

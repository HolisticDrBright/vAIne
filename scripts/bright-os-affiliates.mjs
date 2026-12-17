// Run locally on the Bright OS host. Never include dashboard credentials in the mobile app.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { pathToFileURL } from 'node:url';

export async function publish({token, report, period, apply=false, request=fetch}) {
  if (!token) throw Error('Bright OS reporter token is not configured.');
  const endpoint='http://127.0.0.1:3100/api/brands';
  const options={redirect:'error',signal:AbortSignal.timeout(12000),
    headers:{authorization:'Bearer '+token,'x-agent-name':'codex','content-type':'application/json'}};
  const response=await request(endpoint,options);
  if(!response.ok) throw Error('Brand lookup failed: '+response.status);
  const matches=(await response.json()).brands.filter(b=>b.name.trim().toLowerCase()==='vaine');
  if(matches.length!==1) throw Error('Bright OS requires exactly one vAIne brand. A signed-in dashboard owner must create it if missing.');
  const brand=matches[0];
  if(!apply)return 'Connected to vAIne. No changes made.';
  if(!/^20[0-9]{2}-(0[1-9]|1[0-2])$/.test(period)||!report) throw Error('Provide month YYYY-MM and verified aggregate totals.');
  const metrics=brand.metrics??{};
  const history=metrics.vaineAffiliateMonths??{};
  if(Object.hasOwn(history,period))throw Error('That month is already recorded. Review the existing entry in Bright OS.');
  const update={id:brand.id,metrics:{...metrics,vaineAffiliateMonths:{...history,[period]:report}}};
  const saved=await request(endpoint,{...options,method:'PATCH',body:JSON.stringify(update)});
  if(!saved.ok)throw Error('Dashboard update failed: '+saved.status);
  const stored=(await saved.json()).brand?.metrics?.vaineAffiliateMonths?.[period];
  if(!stored||Object.keys(report).some(key=>stored[key]!==report[key]))throw Error('Could not verify saved totals.');
  return 'Verified aggregate report for '+period;
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const apply=process.argv[2]==='--publish';
  let report;
  if(apply){
    const child=spawnSync(process.execPath,[fileURLToPath(new URL('./affiliate-report.mjs',import.meta.url))],{input:readFileSync(0),encoding:'utf8'});
    if(child.status!==0)throw Error('Invalid aggregate totals. Check affiliate-report.mjs input fields.');
    report=JSON.parse(child.stdout);
  }
  console.log(await publish({token:process.env.AGENT_API_TOKEN,apply,report,period:process.argv[3]}));
}

/** Server-side pilot only. No production imports, credentials, persistence or automatic fallback. */
const base = 'https://yce-api-01.makeupar.com/s2s/v2.0';
export const concerns = Object.freeze(['texture','pore','wrinkle','redness','age_spot','moisture','radiance','acne']);
export const unitsPerScan = 12;
const retakes = new Map([
  ['error_src_face_too_small','Move closer so your face fills most of the width.'],
  ['error_src_face_out_of_bound','Center your full face inside the guide.'],
  ['error_lighting_dark','Face indirect daylight, then retake.'],
  ['error_below_min_image_size','Retake at a higher resolution.'],
  ['error_exceed_max_image_size','Use a smaller image.'],
]);
export function readScores(rows) {
  if (!Array.isArray(rows)) throw Error('Missing score list');
  const scores = {};
  for (const key of concerns) {
    const hits=rows.filter(row=>row?.type===key);
    const value=hits[0]?.raw_score;
    if(hits.length!==1 || !Number.isFinite(value) || value<1 || value>100)
      throw Error('Missing, duplicate or invalid raw score');
    scores[key]=value;
  }
  return scores;
}

// Require callers to supply their own authorized transport and unit reservation.
// A comparison harness can supply an entirely offline stub.
export async function runPilot({front, key, consent, reserve, transport, pause=ms=>new Promise(r=>setTimeout(r,ms))}) {
  if(!key || consent!=='perfect-front-v1' || front?.angle!=='front' ||
    !(front.bytes instanceof Uint8Array) || front.bytes.length>8*1024*1024 ||
    front.bytes[0]!==255 || front.bytes[1]!==216 || !Number.isInteger(front.width) ||
    !Number.isInteger(front.height) || Math.min(front.width,front.height)<480 ||
    Math.max(front.width,front.height)>2560 || front.metadataRemoved!==true ||
    typeof transport!=='function') throw Error('Invalid pilot input');
  if(await reserve(unitsPerScan)!==true) throw Error('Pilot budget unavailable');
  const signal=AbortSignal.timeout(75000);
  async function api(path,body) {
    const r=await transport(base+path,{method:body?'POST':'GET',signal,redirect:'error',
      headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
      body:body?JSON.stringify(body):undefined});
    const envelope=await r.json();
    const code=envelope?.data?.error_code ?? envelope?.error_code;
    if(retakes.has(code)) return {retake:retakes.get(code)};
    if(!r.ok || envelope?.status!==200 || !envelope.data) throw Error('Provider request failed');
    return envelope.data;
  }
  const upload=await api('/file',{files:[{file_name:'front.jpg',file_size:front.bytes.length,content_type:'image/jpeg'}]});
  const file=upload.files?.[0], req=file?.requests?.[0];
  if(typeof file?.file_id!=='string'||!file.file_id||req?.method!=='PUT') throw Error('Missing upload ticket');
  const url=new URL(req.url);
  if(url.origin!=='https://yce-us.s3-accelerate.amazonaws.com'||url.username||url.password)
    throw Error('Unverified upload host');
  const put=await transport(url.href,{method:'PUT',signal,redirect:'error',headers:{'Content-Type':'image/jpeg'},body:front.bytes});
  if(!put.ok) throw Error('Upload failed');
  const path='/task/skin-analysis';
  const task=await api(path,{src_file_id:file.file_id,dst_actions:concerns,format:'json'});
  if(task.retake) return {retake:task.retake};
  if(typeof task.task_id!=='string'||!/^[a-zA-Z0-9_-]+$/.test(task.task_id)) throw Error('Missing task');
  for(let i=0;i<24;i++){
    await pause(2500);
    const data=await api(path+'/'+task.task_id);
    if(data.retake) return {retake:data.retake};
    if(data.task_status==='success') return {scores:readScores(data.results?.output)};
    if(data.task_status!=='running') throw Error('Analysis unavailable');
  }
  throw Error('Analysis timed out');
}

// Node 22+ on a Fly.io Sprite. No API keys or direct requests to NASA.
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync, renameSync, existsSync, mkdirSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import Orbit from './planner.js';
const root=dirname(fileURLToPath(import.meta.url));
const read=p=>readFileSync(p,'utf8');
const save=(p,s)=>{
  mkdirSync(dirname(p),{recursive:true});
  const tmp=p+'.'+process.pid+'.part';
  writeFileSync(tmp,s,{mode:0o600});
  renameSync(tmp,p);
};
export function gateway(info) {
  const c=info?.connector;
  if(info?.match!=='connected'||c?.provider!=='custom_api'||c?.upstream_host!=='api.nasa.gov'||
    c?.display_name!=='purl-orbit') throw Error('Connect purl-orbit to api.nasa.gov in your Fly dashboard.');
  const u=new URL(c.gateway_base_url);
  if(u.origin!=='http://sprite.internal'||u.search||u.hash||u.username||u.password||
    !/^\/v1\/gateway\/custom_api\/[a-zA-Z0-9_-]+\/?$/.test(u.pathname))
    throw Error('Unexpected connector gateway.');
  return u.href.replace(/\/$/,'');
}
export async function observe(start) {
  const dates=Orbit.week(start);
  const info=JSON.parse(execFileSync('sprite-env',['connectors','find','api.nasa.gov'],
    {encoding:'utf8',timeout:8000,stdio:['ignore','pipe','ignore']}));
  const url=gateway(info)+'/neo/rest/v1/feed?start_date='+start+'&end_date='+dates[6];
  const res=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(14000),headers:{Accept:'application/json'}});
  if(res.status!==200)throw Error('Connector HTTP '+res.status);
  const days=Orbit.summarize(await res.json(),start);
  return {start,days,source:'NASA NeoWs',via:'Fly Sprites connector',fetched:new Date().toISOString()};
}
export async function obtain(start,dir,refresh,source=observe){
  const key=join(dir,Orbit.week(start)[0]+'.json');
  const old=existsSync(key)?JSON.parse(read(key)):null;
  const age=old?Date.now()-Date.parse(old.fetched):Infinity;
  if(old && old.start===start && !refresh && age>=0 && age<21600000)return {...old,mode:'cached'};
  try {
    const clean=await source(start);
    if(clean.start!==start||!clean.days.some(d=>d.closest))throw Error('No approaches received.');
    Orbit.plan(clean.days,120);
    save(key,JSON.stringify(clean));
    return {...clean,mode:'fresh'};
  } catch(e) {
    if(old && old.start===start)return {...old,mode:'stale'};
    throw e;
  }
}
export function build(snapshot,budget,file,progress=null) {
  if(progress&&progress.start!==snapshot.start) throw Error('Different week.');
  const initial=Orbit.plan(snapshot.days,budget,progress?.locked);
  const input=JSON.stringify({snapshot,initial,progress}).replace(/</g,'\\u003c');
  const html=read(join(root,'view.html')).replace('/*DATA*/',()=>input)
    .replace('/*PLANNER*/',()=>read(join(root,'planner.js')))
    .replace('/*WORKSHOP*/',()=>read(join(root,'workshop.js')));
  save(file,html);
  return initial;
}
async function main(){
  const {values:o}=parseArgs({options:{
    week:{type:'string'}, stitches:{type:'string'}, refresh:{type:'boolean'}, resume:{type:'string'},
    out:{type:'string',default:'index.html'}, sample:{type:'boolean'}
  }});
  const progress=o.resume?Orbit.project(JSON.parse(read(o.resume))):null;
  const budget=Number(o.stitches??progress?.budget??224);
  if(!Number.isSafeInteger(budget)||budget<7||budget>350)throw Error('Choose 7–350 stitches.');
  const out=resolve(o.out);
  if(!out.endsWith('.html')||out===join(root,'view.html'))throw Error('Choose an HTML output file.');
  const start=o.week||progress?.start||new Date().toISOString().slice(0,10);
  if(progress&&progress.start!==start)throw Error('Choose the saved week.');
  if(o.sample&&o.week)throw Error('Cannot change the sample week.');
  const snapshot=o.sample ? {...JSON.parse(read(join(root,'sample.json'))),mode:'sample'} :
    await obtain(start,join(root,'.weeks'),o.refresh);
  const p=build(snapshot,budget,out,progress);
  console.log(snapshot.mode, snapshot.source, snapshot.via, snapshot.fetched);
  console.log('UTC week',snapshot.start,'approaches',snapshot.days.reduce((n,d)=>n+d.count,0));
  console.log('Selected',p.panels.filter(d=>d.cost).length,'motifs. Stitches',p.used,'of',budget,'yarn',p.yarn.join('/'));
  if(progress)console.log('Protected',p.reserved,'stitches. Planned',p.used-p.reserved,'new stitches.');
  console.log('Created a self-contained HTML pattern.');
  if(snapshot.mode==='stale')process.exitCode=2;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  main().catch(err=>{
    // Do not include upstream bodies, local paths, connector identifiers or debug output.
    console.error(/^Connector HTTP \d+$/.test(err.message)?err.message:
      'Could not build. Check your week, connector, stitch budget and output location.');
    process.exitCode=1;
  });
}

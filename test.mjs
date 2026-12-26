import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import Orbit from './planner.js';
import {gateway,obtain,build} from './agent.mjs';
const sample=JSON.parse(readFileSync(new URL('./sample.json',import.meta.url),'utf8'));
const {days,start}=sample;
const current=()=>({...sample,fetched:new Date().toISOString()});
const fixture=fn=>async t=>{
  const dir=mkdtempSync(join(tmpdir(),'purl-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  return fn(dir);
};
const feed=(km=40)=>({element_count:1,near_earth_objects:{[start]:[{
  id:'12',name:'Example',links:{internal:'not-exportable'},close_approach_data:[{
    close_approach_date:start,orbiting_body:'Earth',miss_distance:{kilometers:km},relative_velocity:{kilometers_per_second:18}
  }]
}]}});
test('the UTC calendar crosses a year boundary and leap days',()=>{
  assert.equal(Orbit.week(start).at(-1),'2027-01-01');
  assert.equal(Orbit.week('2024-02-28')[1],'2024-02-29');
  for(const bad of ['2026-02-29','bad','2026-01-01?key',''])assert.throws(()=>Orbit.week(bad));
});
test('38 approaches in the sanitized seven-day snapshot',()=>{
  assert.equal(days.reduce((n,d)=>n+d.count,0),38);
  assert.equal(Orbit.plan(days,224).used,221);
});
test('quiet days have no phantom observations',()=>{
  const d=Orbit.summarize(feed(),start);
  assert.equal(d[1].closest,null);
  assert.equal(Orbit.plan(d,50).panels[1].cost,0);
  assert.ok(!JSON.stringify(d).includes('not-exportable'));
});
test('closest pass wins, even with duplicates and shuffled order',()=>{
  const d=feed(444),rocks=d.near_earth_objects[start];
  rocks.push({...feed(333).near_earth_objects[start][0],id:'9'},feed(1).near_earth_objects[start][0]);
  d.element_count=3;
  const [best]=Orbit.summarize(d,start);
  assert.equal(best.count,2);assert.equal(best.closest.km,1);
  rocks.reverse();assert.deepEqual(Orbit.summarize(d,start)[0],best);
});
test('a partial week or invalid measurements fail closed',()=>{
  for(const d of [null,feed(-3),feed(Infinity),feed(''),{...feed(),element_count:8}])
    assert.throws(()=>Orbit.summarize(d,start));
});
test('all 344 allowed budgets honor the cap and exact yarn counts',()=>{
  for(let limit=7;limit<=350;limit++){
    const p=Orbit.plan(days,limit);
    assert.ok(p.used<=limit);
    assert.ok(p.panels.every(x=>x.cost>=1));
    assert.equal(p.rows.length,21);
    assert.ok(p.rows.every(r=>/^[0123]{63}$/.test(r)));
    for(let i=0;i<3;i++)assert.equal(p.yarn[i],[...p.rows.join('')].filter(v=>Number(v)===i+1).length);
  }
});
test('allocation is optimal against independent enumeration of all 279936 alternatives',()=>{
  const weights=days.map(d=>100+Math.round(100/(1+d.closest.km/384400/12)));
  const gain=[0,16,26,52,73,80],cost=[1,5,8,21,37,47];
  const best=Array(351).fill(-Infinity);
  const walk=(i,spent,utility)=>{
    if(i===7){best[spent]=Math.max(best[spent],utility);return}
    for(let j=0;j<6;j++)walk(i+1,spent+cost[j],utility+weights[i]*gain[j]);
  };
  walk(0,0,0);
  for(const n of [7,13,55,88,125,224,300,350]){
    const p=Orbit.plan(days,n);
    assert.equal(p.panels.reduce((a,p,i)=>a+weights[i]*gain[p.level],0),Math.max(...best.slice(0,n+1)));
  }
});
test('the row guide losslessly reconstructs every printed stitch',()=>{
  for(const n of [7,61,154,224,350]){
    const {rows}=Orbit.plan(days,n);
    for(const {row,spans} of Orbit.instructions(rows)){
      const result=Array(63).fill('0');
      for(const span of spans){
        const [letter,range]=span.split(' '),[a,b=a]=range.split('–').map(Number);
        for(let k=a-1;k<b;k++)result[k]=String('ABC'.indexOf(letter)+1);
      }
      assert.equal(result.join(''),rows[21-row]);
    }
  }
});
test('completed panel survives less time and revised NASA observation',()=>{
  const p=Orbit.plan(days,224).panels[4],copy=structuredClone(days);
  copy[4].closest=null;
  const locked={[p.day.date]:{day:p.day,level:p.level}};
  assert.deepEqual(Orbit.plan(copy,55,locked).panels[4],p);
  assert.throws(()=>Orbit.plan(copy,p.cost,locked));
  assert.throws(()=>Orbit.plan(days,6));
});
test('resume stores only allowlisted data and rejects foreign dates',()=>{
  const d=days[0],saved={schema:1,start,locked:{[start]:{day:d,level:1}},palette:1,budget:190};
  assert.deepEqual(Orbit.project({...saved,private:'drop'}),saved);
  for (const change of [{start:'2020-01-01'},{budget:Infinity},{palette:9},{schema:2}])
    assert.throws(()=>Orbit.project({...saved,...change}));
});
test('gateway origin, route, upstream, name and access must all match',()=>{
  const base='http://sprite.internal/v1/gateway/custom_api/example';
  const connector={provider:'custom_api',gateway_base_url:base,upstream_host:'api.nasa.gov',display_name:'purl-orbit'};
  const pick=(extra,match='connected')=>gateway({connector:{...connector,...extra},match});
  assert.equal(pick({}),base);
  for(const gateway_base_url of ['http://invalid.local',base+'/sub',base+'?auth=bad',base.replace('sprite','user@sprite')])
    assert.throws(()=>pick({gateway_base_url}));
  assert.throws(()=>pick({},'restricted'));assert.throws(()=>pick({upstream_host:'example.org'}));
  assert.throws(()=>pick({display_name:'wrong'}));
});
test('cache coalesces runs and serves marked stale data if refresh fails',fixture(async dir=>{
  const offline=async()=>{throw Error('offline')};
  await assert.rejects(obtain(start,dir,false,offline));
  assert.equal((await obtain(start,dir,false,current)).mode,'fresh');
  assert.equal((await obtain(start,dir,false,offline)).mode,'cached');
  assert.equal((await obtain(start,dir,true,offline)).mode,'stale');
  assert.equal((await obtain(start,dir,true,()=>({...sample,days:[]}))).mode,'stale');
  assert.equal((await obtain(start,dir,false,offline)).mode,'cached');
}));
test('static build strips active markup from input and uses no external scripts',fixture(dir=>{
  const file=join(dir,'render.html');
  const copy=structuredClone(sample);
  copy.days[0].closest.name='</script><script>test</script>';
  build(copy,224,file);
  const html=readFileSync(file,'utf8');
  assert.equal((html.match(/<\/script>/g)||[]).length,1);
  assert.ok(!html.includes('<script src'));
  assert.match(html,/connect-src 'none'/);
}));

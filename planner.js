/* A stitch is one V worked over a stockinette stitch in contrasting yarn.
   Each 9 x 21 panel is independent. No strands run between days. */
const Orbit = (() => {
  const W = 9, H = 21, gap = 384400;
  const shapes = [
    ['1'],
    ['.1.','111','.1.'],
    ['..1..','..2..','12.21','..2..','..1..'],
    ['...1...', '.1.2.1.', '..121..','1223221','..121..','.1.2.1.','...1...'],
    ['....1....','.1..2..1.','..12221..','..23332..','122313221','..23332..','..12221..','.1..2..1.','....1....'],
    ['..1...1..','11..2..11','.1223221.','..23132..','123111321','..23132..','.1223221.','11..2..11','..1...1..']
  ];
  const costs = shapes.map(s => s.join('').replace(/\./g,'').length);
  const economy = [0, 16, 26, 52, 73, 80];
  const styles = ['Spark', 'Pin star', 'Halo', 'Snow star', 'Nova', 'Supernova'];
  const dateKey = s => {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s) ||
        !Number.isFinite(Date.parse(s)) || new Date(s).toISOString().slice(0,10) !== s) throw Error('Choose a valid start date.');
    return s;
  };
  function week(start){
    dateKey(start);
    return Array.from({length:7},(_,n)=>new Date(Date.parse(start)+86400000*n).toISOString().slice(0,10));
  }
  // Keep a single close approach per object per UTC day. Never export upstream links.
  function summarize(data,start){
    const raw = data?.near_earth_objects;
    if (!raw || !Number.isSafeInteger(data.element_count)) throw Error('Feed unavailable.');
    const calendar = week(start);
    const groups = calendar.map(date=>raw[date]??[]);
    if (groups.some(g=>!Array.isArray(g)) || groups.flat().length!==data.element_count)
      throw Error('Partial response. Keeping the last good week.');
    return calendar.map((date,i)=>{
      const map = new Map();
      for (const rock of groups[i]) {
        if (!/^\d{1,16}$/.test(rock.id) || typeof rock.name!=='string') throw Error('Incomplete asteroid.');
        const approaches = rock.close_approach_data.filter(a=>a.close_approach_date===date && a.orbiting_body==='Earth');
        if(!approaches.length) throw Error('Missing Earth encounter.');
        for(const flyby of approaches) {
          const km = Number(flyby.miss_distance.kilometers), speed = Number(flyby.relative_velocity.kilometers_per_second);
          if(!Number.isFinite(km) || km<=0 || !Number.isFinite(speed) || speed<=0) throw Error('Missing measurements.');
          const name=rock.name.replace(/[^A-Za-z0-9() ._\/-]/g,'').slice(0,50);
          if(!map.has(rock.id)||km<map.get(rock.id).km)
            map.set(rock.id,{id:String(rock.id),name,km,speed});
        }
      }
      const all = Array.from(map.values()).sort((a,b)=>a.km-b.km||a.id.localeCompare(b.id));
      return {date,count:all.length,closest:all[0]||null};
    });
  }
  function panel(day, level) {
    const grid=Array.from({length:H},()=>Array(W).fill(0));
    if (!day.closest) return {day,level:-1,rows:grid.map(r=>r.join('')),cost:0};
    const dist=day.closest.km/gap;
    // A closer pass sits lower, near the sweater's hem. One row per ten lunar distances.
    const center=Math.max(5,Math.min(15,15-Math.floor(dist/10)));
    const shape=shapes[level], a=(W-shape.length)/2;
    const variant=day.closest.speed>=20?2:day.closest.speed>=10?1:0;
    shape.forEach((line,y)=>[...line].forEach((v,x)=>{
      if(v!=='.')grid[y+center-Math.floor(shape.length/2)][a+x]=1+(Number(v)-1+variant)%3;
    }));
    return {day,level,rows:grid.map(r=>r.join('')),cost:costs[level]};
  }
  function plan(days,budget,locked={}) {
    if (!Array.isArray(days)||days.length!==7||!Number.isSafeInteger(budget)||budget<0) throw Error('Invalid week or stitch limit.');
    const fixed=days.map(d=>{
      const entry=locked[d.date];
      if(!entry)return null;
      if(entry.day?.date!==d.date || !Number.isSafeInteger(entry.level) || entry.level<0 || entry.level>=costs.length ||
          !entry.day.closest || !Number.isFinite(entry.day.closest.km) || !Number.isFinite(entry.day.closest.speed))
        throw Error('Invalid saved panel.');
      return panel(entry.day,entry.level);
    });
    const reserved=fixed.reduce((a,p)=>a+(p?.cost||0),0);
    const min=reserved+days.filter((d,i)=>!fixed[i]&&d.closest).length;
    if(budget<min)throw Error('This design needs at least '+min+' stitches including finished panels.');
    // Multiple-choice knapsack. A concave reward spreads detail across the week.
    // Weight closer visits more. Never overwrite a finished day on a revised feed.
    let dp = new Map([[reserved,{score:0,picks:[]}]]);
    for(let i=0;i<days.length;i++){
      const d=days[i], next=new Map();
      const options=fixed[i]?[fixed[i]]:d.closest?costs.map((_,l)=>panel(d,l)):[panel(d,-1)];
      const weight=d.closest ? 100+Math.round(100/(1+d.closest.km/gap/12)) : 0;
      for(const [used,partial] of dp) for(const p of options){
        const n=used+(fixed[i]?0:p.cost);
        if(n>budget)continue;
        const score=partial.score+(fixed[i]||p.level<0?0:weight*economy[p.level]);
        if(!next.has(n)||score>next.get(n).score) next.set(n,{score,picks:partial.picks.concat(p)});
      }
      dp=next;
    }
    const [used,best]=Array.from(dp).sort((a,b)=>b[1].score-a[1].score||a[0]-b[0])[0];
    const rows=Array.from({length:H},(_,y)=>best.picks.map(p=>p.rows[y]).join(''));
    const yarn=[1,2,3].map(v=>rows.join('').split(String(v)).length-1);
    if(yarn.reduce((a,b)=>a+b,0)!==used)throw Error('Chart count mismatch.');
    return {rows,yarn,used,budget,reserved,panels:best.picks};
  }
  // Human-readable duplicate-stitch directions. Columns counted from the left,
  // row one is at the bottom, intervals inclusive.
  function instructions(rows) {
    return rows.map((row,i)=>{
      const spans=[];
      for(const m of row.matchAll(/([123])\1*/g)){
        const start=m.index+1,end=m.index+m[0].length;
        spans.push('ABC'[Number(m[1])-1]+' '+start+(start===end?'':'–'+end));
      }
      return {row:rows.length-i,spans};
    }).reverse();
  }
  // Only persist reviewed public fields. Drop unrelated metadata on import.
  function project(p){
    const valid=week(p.start);
    if(p.schema!==1||!Number.isInteger(p.palette)||p.palette<0||p.palette>3||
       !Number.isInteger(p.budget)||p.budget<7||p.budget>350||!p.locked||typeof p.locked!=='object')
      throw Error('Invalid project settings.');
    const locked={};
    for(const [date,value] of Object.entries(p.locked)){
      const {level,day}=value;
      const {id,name,km,speed}=day.closest;
      if(!valid.includes(date)||date!==day.date||!Number.isInteger(level)||level<0||level>=costs.length||
         !Number.isInteger(day.count)||day.count<1||!Number.isFinite(km)||km<=0||!Number.isFinite(speed)||speed<=0||
         typeof id!=='string'||!/^\d{1,16}$/.test(id)||typeof name!=='string'||!/^[A-Za-z0-9() ._\/-]{1,50}$/.test(name))
        throw Error('Invalid saved panel.');
      locked[date]={level,day:{date,count:day.count,closest:{id,name,km,speed}}};
    }
    return {schema:1,start:p.start,palette:p.palette,budget:p.budget,locked};
  }
  return {week,plan,summarize,instructions,panel,styles,gap,H,W,costs,project};
})();
if(typeof module!=='undefined' && module.exports)module.exports=Orbit;

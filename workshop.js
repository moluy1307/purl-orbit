const $=id=>document.getElementById(id);
const {snapshot:S,initial}=RUN;
const days=S.days;
const utc=(date,opt)=>new Date(date+'T00:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',...opt});
const short=d=>utc(d,{month:'short',day:'numeric'});
const weekTitle=short(days[0].date)+(days[0].date.slice(0,4)===days[6].date.slice(0,4)?'':', '+days[0].date.slice(0,4))+' – '+short(days[6].date)+', '+days[6].date.slice(0,4);
const stamp=new Date(S.fetched).toISOString().slice(0,16).replace('T',' ')+' UTC';
const total=days.reduce((n,d)=>n+d.count,0);
const choices=[
  ['Cranberry sky','#b62e39','#ffe7b2','#5ee6cf','#ff9676','#651e32'],
  ['Midnight mint','#134358','#fff1bd','#ff8f86','#57debc','#0c293f'],
  ['Disco plum','#652677','#fcee61','#62f0eb','#ff84b9','#39194e'],
  ['Pine & snow','#145249','#fff4d7','#f67548','#ffc549','#0c333a']
];
const storageKey='purlorbit-v1-'+S.start+'-'+S.fetched+'-'+initial.budget+'-'+JSON.stringify(RUN.progress);
let state={schema:1,start:S.start,locked:{},palette:0,...RUN.progress,budget:initial.budget};
let selected=days.reduce((best,d,i)=>(d.closest?.km??Infinity)<(days[best].closest?.km??Infinity)?i:best,0);
let plan=initial, temporary=false;
try{
  const saved=JSON.parse(localStorage.getItem(storageKey));
  if(saved&&Number.isInteger(saved.palette)&&choices[saved.palette]&&saved.budget>=7&&saved.budget<=350){
    const test=Orbit.plan(days,saved.budget,saved.locked);
    state=Orbit.project(saved);plan=test;
  }
}catch{temporary=true}
function save(){
  try{localStorage.setItem(storageKey,JSON.stringify(state))}
  catch{temporary=true}
  $('notice').textContent=temporary?'Using this tab only. Save your chart before leaving.':'';
}
function label(day){return day.closest?.name.replace(/^\((.+)\)$/,'$1')||'Quiet sky'}
function el(tag,text,cls){
  const x=document.createElement(tag);if(cls)x.className=cls;
  if(text!==undefined)x.textContent=text;return x;
}
const fmt=n=>n.toFixed(1);
const c=$('jumper').getContext('2d');
c.scale(2,2);
let art;
function backdrop(){
  const cache=document.createElement('canvas');
  cache.width=1380;cache.height=1250;
  const g=cache.getContext('2d');g.scale(2,2);
  const [,base,cream,ice,fire,dark]=choices[state.palette];
  const yarn=[base,cream,ice,fire,dark];
  let seed=222;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  function path(d,fill,stroke,w=1){
    const p=new Path2D(d);if(fill){g.fillStyle=fill;g.fill(p)}
    if(stroke){g.lineWidth=w;g.strokeStyle=stroke;g.stroke(p)}
  }
  function dot(x,y,r,col){g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
  for(let i=0;i<175;i++)dot(random()*690,random()*625,random()*1.3+.4,'rgba(247,243,204,'+(.2+.65*random())+')');
  for(const [x,y,s] of [[85,122,12],[577,88,8],[624,181,14],[134,528,9],[557,525,14],[310,60,5],[38,300,6],[655,420,7]]){
    g.save();g.translate(x,y);g.scale(s/10,s/10);path('M0 -11 Q1 -1 8 0 Q1 1 0 11 Q-1 1 -8 0 Q-1 -1 0 -11','#ffecb2');g.restore()
  }
  g.save();g.translate(345,305);g.rotate(-.47);g.strokeStyle='#9acfcd4a';g.lineWidth=1.2;g.setLineDash([2,6]);
  g.beginPath();g.ellipse(0,0,364,195,0,0,Math.PI*2);g.stroke();
  g.restore();
  // A ribbed stitch is made from two twisted strands with a small highlight.
  function knit(x,y,color,w=5,h=5.8){
    g.save();g.translate(x,y);g.scale(w/5,h/5.8);
    g.lineCap='round';
    for(const [offset,width,col] of [[.5,2.7,'#210c282e'],[0,2.2,color],[-.4,.56,'#fff7d94a']]){
      g.strokeStyle=col;g.lineWidth=width;g.beginPath();
      g.moveTo(-1.75,-2.7+offset);g.quadraticCurveTo(-1.7,.1+offset,-.12,1.9+offset);
      g.moveTo(1.75,-2.7+offset);g.quadraticCurveTo(1.7,.1+offset,.12,1.9+offset);g.stroke();
    }
    g.restore();
  }
  const tree=['...1...','..111..','.11111.','...1...','..111..','.11111.','1111111','...2...'];
  const star=['1...1...1','.1..1..1.','..11111..','..12221..','111232111','..12221..','..11111..','.1..1..1.','1...1...1'];
  const sat=['....111....','..1122211..','.122222221.','.1222222113','12221113331','13331112221','3112222221.','.122222221.','..1122211..','....111....'];
  function picture(mat,x,y){return Number(mat[y]?.[x]||0)||0}
  function band(x,y){
    x+=1500;
    if(y<0)return 0;
    if(y===0||y===16)return 4;
    if(y===1||y===15)return 1;
    if(y===2||y===14)return x%2?4:3;
    if(y<4||y>12)return 4;
    const a=Math.abs(y-8),b=Math.abs(x%10-5);
    return a+b===4||a+b===5?1:a+b<=1?3:a===0&&b===2?2:4;
  }
  function rib(x,y,w,h){
    g.fillStyle=dark;g.fillRect(x,y,w,h);
    for(let i=x+3;i<x+w;i+=6){
      g.fillStyle=base;g.fillRect(i-2,y,4.3,h);
      g.fillStyle='#fff9e22e';g.fillRect(i-1.8,y,.9,h);
      for(let j=3;j<h;j+=4.3)knit(i,y+j,j>9&&j<15?cream:j>14&&j<19?ice:base,4,4.8);
    }
  }
  function shadow(){g.shadowColor='#071a22bb';g.shadowOffsetY=21;g.shadowBlur=27}
  for(const sign of [-1,1]){
    g.save();g.translate(345+sign*135,116);g.scale(sign,1);g.rotate(-.29);
    const sleeve='M-43 11 Q23 -22 58 28 C85 112 83 232 94 302 L96 331 Q55 348 -1 340 L-5 309 L-65 123 Z';
    g.save();shadow();path(sleeve,base);g.restore();
    g.clip(new Path2D(sleeve));g.fillStyle=base;g.fillRect(-70,-10,180,365);
    for(let y=0;y<59;y++)for(let x=-13;x<20;x++){
      const a=x+18;
      let n=y>=14&&y<=30?band(a+4,y-14):y>=40&&y<=56?band(a,y-40):0;
      if(y>=31&&y<40)n=picture(star,a%12,y-31);
      if(y<14&&y%5===1&&a%4===0)n=3;
      knit(x*5,y*5.8,yarn[n]);
    }
    rib(-4,304,107,42);
    let shade=g.createLinearGradient(-19,0,94,0);
    shade.addColorStop(0,'#00122370');shade.addColorStop(.54,'#faf7ce06');shade.addColorStop(1,'#0f0e263e');g.fillStyle=shade;g.fillRect(-70,0,180,360);g.restore();
  }
  const body='M269 91 C249 93 192 109 169 124 Q140 163 177 243 L171 483 Q166 506 180 530 Q345 551 510 530 Q523 508 519 483 L513 243 Q550 163 521 124 C498 109 441 93 421 91 Z';
  g.save();shadow();path(body,base);g.restore();
  g.save();g.clip(new Path2D(body));
  for(let y=0;y<79;y++)for(let x=-40;x<=40;x++){
    let n=0;
    const z=x+45;
    if(y<8)n=z%4===0&&y%4===1?1:0;
    else if(y<=17)n=picture((Math.floor(z/15)%2?star:sat),z%15-2,y-8);
    else if(y<=25)n=band(z+1,y-18);
    else if(y===26||y===47)n=1;
    else if(y>=48&&y<65)n=band(z+2,y-48);
    else if(y>=65)n=picture(tree,(z+5)%10-1,y-65);
    knit(345+x*5,91+y*5.8,yarn[n]);
  }
  rib(165,506,360,37);
  let shade=g.createLinearGradient(169,0,520,0);
  for(const [k,v] of [[0,'#18152a55'],[.07,'#2916260e'],[.36,'#fff6c50d'],[.8,'#39102308'],[1,'#1911265e']])shade.addColorStop(k,v);
  g.fillStyle=shade;g.fillRect(139,80,419,480);
  g.restore();
  path('M263 91 Q345 66 427 91 Q423 149 345 154 Q267 149 263 91',dark);
  path('M269 92 Q345 72 421 92 Q390 117 345 118 Q300 117 269 92','#211b28');
  for(let i=0;i<=52;i++){
    const a=Math.PI*i/52;
    const x=345-77*Math.cos(a),y=94+45*Math.sin(a);
    g.save();g.translate(x,y);g.rotate(Math.atan2(45*Math.cos(a),77*Math.sin(a)));rib(-2.9,-14,5.8,28);g.restore()
  }
  art={cache};
}
function paint(){
  if(!art)backdrop();
  const [,base,...colors]=choices[state.palette];
  c.clearRect(0,0,690,625);c.drawImage(art.cache,0,0,690,625);
  for(let y=0;y<21;y++)for(let x=0;x<63;x++){
    const v=Number(plan.rows[y][x]);if(!v)continue;
    const px=345+(x-31)*5,py=91+(26+y)*5.8;
    c.save();c.translate(px,py);c.lineCap='round';c.lineJoin='round';
    for(const [dy,width,color] of [[.25,3.6,'#190b243a'],[0,2.8,colors[v-1]],[-.5,.7,'#ffffff99']]){
      c.lineWidth=width;c.strokeStyle=color;c.beginPath();
      c.moveTo(-1.75,-2.5+dy);c.lineTo(0,1.9+dy);c.lineTo(1.75,-2.5+dy);c.stroke();
    }
    c.restore()
  }
  const [x,y]=[345+(selected-3)*45,91+46.9*5.8];
  c.fillStyle='#fffcdb';c.beginPath();c.moveTo(x-4,y+3);c.lineTo(x,y-2);c.lineTo(x+4,y+3);c.fill();
  c.textAlign='center';c.fillStyle='#f7ecce';c.font='italic 20px Georgia';
  c.fillText('✦   '+weekTitle+'   ✦',345,570);
}
function mini(canvas,p){
  const g=canvas.getContext('2d'),colors=choices[state.palette];
  g.scale(2,2);g.fillStyle=colors[1];g.beginPath();g.roundRect(3,0,50,48,8);g.fill();
  p.rows.forEach((r,y)=>[...r].forEach((v,x)=>{
    if(v!=='0'){
      g.strokeStyle=colors[Number(v)+1];g.lineWidth=1.9;g.lineCap='round';g.beginPath();
      const xx=28+(x-4)*4.4,yy=24+(y-10)*2.35;
      g.moveTo(xx-1.3,yy-1);g.lineTo(xx,yy+.9);g.lineTo(xx+1.3,yy-1);g.stroke();
    }
  }));
}
const tabs=choices.map((p,i)=>{
  const b=el('button',undefined,'palette');
  b.title=p[0];b.setAttribute('aria-label',p[0]);
  for(const color of p.slice(1,5)){const dot=el('i');dot.style.backgroundColor=color;b.append(dot)}
  b.onclick=()=>{if(Object.keys(state.locked).length)return;state.palette=i;art=null;update()};
  $('palettes').append(b);return b;
});
function focusDay(i){
  selected=i;
  const p=plan.panels[i],d=p.day,a=d.closest;
  Array.from($('days').children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  $('focus').textContent=short(d.date)+' · '+(a?
    label(d)+' was the closest of '+d.count+' at '+fmt(a.km/Orbit.gap)+' lunar distances and '+fmt(a.speed)+' km/s. '+Orbit.styles[p.level]+' uses '+p.cost+' stitches.':
    'No Earth flybys in this feed. Leave its nine columns blank.');
  $('lock').textContent=state.locked[d.date]?'Undo finished panel':'Mark as stitched';
  $('lock').disabled=!a;paint();
}
function update(persist=true){
  plan=Orbit.plan(days,state.budget,state.locked);
  const n=plan.panels.filter(p=>state.locked[p.day.date]).length;
  const min=plan.reserved+plan.panels.filter(p=>p.cost&&!state.locked[p.day.date]).length;
  $('budget').min=Math.max(7,min);$('budget').value=state.budget;
  $('amount').textContent=state.budget;
  $('used').textContent=plan.used+' stitches planned';
  $('spare').textContent=(state.budget-plan.used)+' spare';
  $('colorName').textContent=choices[state.palette][0]+(n?' · locked':'');
  $('caption').textContent='Center band · '+plan.used+' stitches · '+choices[state.palette][0];
  $('progress').textContent=n+' finished · '+(plan.used-plan.reserved)+' stitches left to work';
  tabs.forEach((b,i)=>{b.setAttribute('aria-pressed',String(state.palette===i));b.disabled=!!n});
  const unworked=plan.panels.filter(p=>p.cost&&!state.locked[p.day.date]);
  const peak=unworked.sort((a,b)=>b.cost-a.cost||a.day.closest.km-b.day.closest.km)[0];
  $('decision').textContent=n?
    (unworked.length?'Kept '+plan.reserved+' finished stitches and your yarn colors. Replanned '+unworked.length+' open panels.':'Every panel is finished. Save your sweater as a keepsake.'):
    (peak?'I gave '+short(peak.day.date)+' a '+peak.cost+'-stitch '+Orbit.styles[peak.level].toLowerCase()+' for its close pass. Adjust the limit to replan the whole band.':'No passes this week.');
  $('days').replaceChildren();
  plan.panels.forEach((p,i)=>{
    const d=p.day;
    const b=el('button',undefined,'day');
    b.append(el('span',short(d.date),'small'));
    if(state.locked[d.date])b.append(el('span','✓','pin'));
    const m=el('canvas',undefined,'mini');m.width=112;m.height=96;mini(m,p);
    b.append(m,el('b',label(d)),el('span',p.cost+' stitches','sub'));
    b.onclick=()=>focusDay(i);$('days').append(b)
  });
  focusDay(selected);if(persist)save()
}
function svgItem(name,attrs,txt){
  const e=document.createElementNS('http://www.w3.org/2000/svg',name);
  for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);
  if(txt!==undefined)e.textContent=txt;
  $('grid').append(e)
}
function chart(){
  $('paperTitle').textContent=weekTitle+' · '+plan.used+' stitches';
  const colors=choices[state.palette];
  $('key').replaceChildren();$('grid').replaceChildren();$('lines').replaceChildren();
  plan.yarn.forEach((count,i)=>{
    const key=el('span',undefined,'yarn'),dot=el('i',undefined,'swatch');dot.style.background=colors[i+2];
    key.append(dot,'ABC'[i]+' '+colors[i+2]+' × '+count);$('key').append(key)
  });
  const rect=(x,y,width,height,fill)=>svgItem('rect',{x,y,width,height,fill});
  const text=(x,y,t,size=11)=>svgItem('text',{x,y,'text-anchor':'middle','font-size':size,'font-family':'monospace',fill:'#102731'},t);
  rect(0,0,1060,400,'#fffdf7');
  const ox=47,oy=45,step=15;
  for(let i=0;i<7;i++)text(ox+(i*9+4.5)*step,16,short(days[i].date),13);
  for(let x=0;x<63;x++)text(ox+(x+.5)*step,37,x+1,10);
  plan.rows.forEach((r,y)=>{
    text(ox-17,oy+y*step+11,21-y);text(ox+63*step+16,oy+y*step+11,21-y);
    [...r].forEach((v,x)=>{
      const left=ox+x*step,top=oy+y*step;
      rect(left,top,step,step,v==='0'?(Math.floor(x/9)%2?'#f2f4ee':'#fffdf7'):colors[Number(v)+1]);
      if(v!=='0')text(left+step/2,top+11,'ABC'[v-1]);
    })
  });
  for(let i=0;i<=63;i++)rect(ox+i*step,oy,i%9?.5:1.5,21*step,i%9?'#bbc5bd':'#273c3b');
  for(let i=0;i<=21;i++)rect(ox,oy+i*step,63*step,.55,'#a9bbb3');
  text(520,385,'PURL ORBIT   /   '+weekTitle+'   /   '+plan.yarn.map((n,i)=>'ABC'[i]+' '+colors[i+2]+' × '+n).join('   '),13);
  for(const r of Orbit.instructions(plan.rows)){
    if(!r.spans.length)continue;
    const line=el('div',undefined,'direction');line.append(el('b','R'+r.row),r.spans.join(' · '));$('lines').append(line)
  }
}
$('budget').oninput=()=>{state.budget=Number($('budget').value);update()};
$('lock').onclick=()=>{
  const p=plan.panels[selected],key=p.day.date;
  if(state.locked[key])delete state.locked[key];
  else if(p.cost)state.locked[key]={day:p.day,level:p.level};
  update()
};
$('chart').onclick=()=>{chart();$('pattern').showModal()};
$('print').onclick=()=>window.print();
$('about').onclick=()=>$('source').showModal();
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
function download(url,name){
  const a=el('a');a.href=url;a.download='purl-orbit-'+S.start+name;a.click();
}
$('poster').onclick=()=>download($('jumper').toDataURL('image/png'),'.png');
$('project').onclick=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify(Orbit.project(state))],{type:'application/json'}));
  download(url,'.json');setTimeout(()=>URL.revokeObjectURL(url),30000)
};
$('download').onclick=()=>{
  const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString($('grid'))],{type:'image/svg+xml'}));
  download(url,'.svg');setTimeout(()=>URL.revokeObjectURL(url),30000)
};
$('dates').textContent=weekTitle+' · UTC';
$('summary').textContent='I found '+total+' Earth flybys in NASA’s feed. I picked the closest visitor each day and turned its distance and speed into a pattern for your favorite sweater.';
$('receipt').textContent='NASA NeoWs · '+(S.mode==='stale'?'Stale copy':S.mode==='sample'?'Recorded sample':'Sprite snapshot')+' · '+stamp;
$('stamp').textContent='Source snapshot from '+stamp+'. One lunar distance ≈ 384,400 km. Independent project, no NASA endorsement.';
update(false);

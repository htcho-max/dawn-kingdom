'use strict';
// ---------- 문명의 시대: 유물과 사원 (유물 승리) ----------
// Five relics lie scattered on the map. A soldier picks one up and walks it to a temple;
// each relic in a temple trickles gold, and whoever keeps four of the five for three minutes wins.
const RELIC_KINDS=[['statue','황금 사자상'],['bell','청동 종'],['seal','옥새'],['scroll','두루마리 경전'],['crown','왕관']];
const RELIC_N=Object.fromEntries(RELIC_KINDS);
const RELIC_NEED=4,RELIC_HOLD=180,RELIC_GOLD=0.5;
const canCarry=u=>!!u&&u.kind==='unit'&&!u.dead&&!u.gar&&!u.relic&&['inf','arch','cav'].includes(UD[u.type].cls)&&!UD[u.type].noAtk;
const relicById=(k)=>G.relics&&G.relics.find(r=>r.k===k);
const templeOf=r=>r.in==null?null:G.blds.find(b=>b.id===r.in&&!b.dead)||null;
function relicHold(o){if(!G.relics)return 0;let n=0;for(const r of G.relics){const t=templeOf(r);if(t&&t.owner===o)n++}return n}

function placeRelics(){
  const starts=G.starts,minS=Math.max(10,MW*0.2),cand=[];
  const open=(x,y)=>{for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const i=idx(x+dx,y+dy);if(G.block[i]||G.water[i])return false}return true};
  // only where an army from home can walk (no relics locked inside a forest)
  const reach=new Uint8Array(N),u0=G.units.find(u=>u.owner===0),q=[];PO=0;
  if(u0){const i0=idx(Math.floor(u0.x/T),Math.floor(u0.y/T));reach[i0]=1;q.push(i0);
    while(q.length){const c=q.pop(),cx=c%MW,cy=(c/MW)|0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=cx+dx,ny=cy+dy;if(nx<0||ny<0||nx>=MW||ny>=MH)continue;const ni=idx(nx,ny);if(!reach[ni]&&walk(nx,ny)){reach[ni]=1;q.push(ni)}}}}
  for(let k=0;k<1500;k++){const x=3+Math.floor(Math.random()*(MW-6)),y=3+Math.floor(Math.random()*(MH-6));
    if(!open(x,y)||u0&&!reach[idx(x,y)])continue;if(starts.some(s=>Math.hypot(s.x-x,s.y-y)<minS))continue;cand.push({x,y})}
  const pts=[];
  for(let n=0;n<RELIC_KINDS.length&&cand.length;n++){ // farthest point from the starts and the relics already placed
    let best=null,bd=-1;
    for(const c of cand){let d=1e9;for(const p of pts)d=Math.min(d,Math.hypot(p.x-c.x,p.y-c.y));for(const s of starts)d=Math.min(d,Math.hypot(s.x-c.x,s.y-c.y)*1.4);
      d+=Math.random()*2;if(d>bd){bd=d;best=c}}
    pts.push(best)}
  G.relics=pts.map((p,i)=>({kind:'relic',k:RELIC_KINDS[i][0],x:(p.x+.5)*T,y:(p.y+.5)*T,c:null,in:null}));
  G.relT={};
}
function relicAt(x,y){
  if(!G.relics)return null;let best=null,bd=T*1.1;
  for(const r of G.relics){if(r.c!=null||r.in!=null||!G.exp[idx(Math.floor(r.x/T),Math.floor(r.y/T))])continue;const d=Math.hypot(r.x-x,r.y-y);if(d<bd){bd=d;best=r}}
  return best;
}
function relicSend(u,r){cmdMove(u,r.x,r.y);u.relicGo=r.k}
function nearTemple(u){let best=null,bd=1e9;for(const b of G.blds){if(b.dead||b.type!=='temple'||b.owner!==u.owner||b.built<1)continue;const d=rectDist(u.x,u.y,b);if(d<bd){bd=d;best=b}}return best}
function relicHome(u){const t=nearTemple(u);if(!t)return false;resetU(u);u.state='move';pathTo(u,t);return true}
function pickRelic(u,r){
  r.c=u.id;u.relic=r.k;u.relicGo=null;
  const n=RELIC_N[r.k];
  if(u.owner===0){if(relicHome(u))toast(`${jo(n,'을','를')} 주웠습니다 — 사원으로 옮깁니다`);else toast(`${jo(n,'을','를')} 주웠습니다. 사원(중세)을 지으면 모실 수 있습니다`)}
  else if(visibleTo0(u))toast(`${jo(nameOf(u.owner),'이','가')} ${jo(n,'을','를')} 가져갑니다`);
  play('cmd');
}
function dropRelic(r,at,spread){
  let x=at.x,y=at.y;
  if(spread||!walkPx(x,y)){for(let k=0;k<40;k++){const a=Math.random()*7,d=(spread?2.2:0.6)*T+Math.random()*T*(1+k/10);const nx=at.x+Math.cos(a)*d,ny=at.y+Math.sin(a)*d;
    const tx=Math.floor(nx/T),ty=Math.floor(ny/T);if(tx<1||ty<1||tx>=MW-1||ty>=MH-1)continue;const i=idx(tx,ty);if(!G.block[i]&&!G.water[i]){x=nx;y=ny;break}}}
  r.x=x;r.y=y;r.c=null;r.in=null;
}
function relicTick(dt){
  const R=G.relics;if(!R)return;
  for(const r of R){
    if(r.in!=null){const t=templeOf(r);
      if(!t){const b=G.blds.find(b=>b.id===r.in);dropRelic(r,b?center(b):{x:r.x,y:r.y},true);
        if(b&&(b.owner===0||knownTo0(b)))toast(b.owner===0?`사원이 무너져 ${jo(RELIC_N[r.k],'이','가')} 땅에 떨어졌습니다`:`${nameOf(b.owner)}의 사원이 무너져 ${jo(RELIC_N[r.k],'이','가')} 떨어졌습니다`,b.owner===0);continue}
      G.players[t.owner].gold+=RELIC_GOLD*dt;continue}
    if(r.c!=null){const u=G.units.find(u=>u.id===r.c);
      if(!u||u.dead||u.relic!==r.k){dropRelic(r,{x:r.x,y:r.y});if(u&&u.owner===0)toast(`${jo(RELIC_N[r.k],'을','를')} 떨어뜨렸습니다`,true);continue}
      if(!u.gar){r.x=u.x;r.y=u.y}
      const t=nearTemple(u);
      if(t&&!u.gar&&rectDist(u.x,u.y,t)<T*1.6){r.in=t.id;r.c=null;u.relic=null;
        const c=center(t);r.x=c.x;r.y=c.y;
        const n=relicHold(t.owner);
        if(t.owner===0)toast(`${jo(RELIC_N[r.k],'을','를')} 사원에 모셨습니다 (${n}/${R.length})${n<RELIC_NEED?'':' — 3분 동안 지키면 승리!'}`);
        else if(knownTo0(t)||n>=RELIC_NEED-1)toast(`${jo(nameOf(t.owner),'이','가')} 유물을 ${n}개 모았습니다`,foe(0,t.owner)&&n>=RELIC_NEED-1);
        play('build');if(u.owner!==0&&u.state==='move')stopU(u)}
    }
  }
  for(const u of G.units){
    if(u.dead||!u.relicGo)continue;const r=relicById(u.relicGo);
    if(!r||r.c!=null||r.in!=null){u.relicGo=null;continue}
    if(Math.hypot(u.x-r.x,u.y-r.y)<T*1.8&&!u.gar)pickRelic(u,r);
    else if(u.state==='idle'){if(u.owner===0||u.relicTry>2)u.relicGo=null;else{u.relicTry=(u.relicTry||0)+1;cmdMove(u,r.x,r.y);u.relicGo=r.k}}
  }
  // the three-minute hold
  G.relTk=(G.relTk||0)-dt;if(G.relTk>0)return;G.relTk=0.5;
  if(G.opt.relicWin===false)return;
  G.relT=G.relT||{};
  for(let o=0;o<G.np;o++){
    const n=relicHold(o);
    if(n>=RELIC_NEED&&!G.players[o].out){
      if(G.relT[o]==null){G.relT[o]=G.t;const tp=G.blds.find(b=>b.owner===o&&b.type==='temple'&&!b.dead&&b.built>=1),tc=tp?center(tp):null;
        if(tc)celebrate(tc.x,tc.y,o,`<div class="relrow">${G.relics.filter(r=>{const t=templeOf(r);return t&&t.owner===o}).map(r=>`<img src="art/relics/${r.k}.webp" alt="">`).join('')}</div><b>유물 ${n}개를 모았습니다!</b><span>${RELIC_HOLD/60}분 동안 사원을 지키면 승리합니다</span>`);else play('ageup');
        if(o!==0)toast(`${jo(nameOf(o),'이','가')} 유물 ${n}개를 모았습니다 — ${RELIC_HOLD/60}분 안에 사원을 무너뜨리세요`,o!==0&&foe(0,o))}
      else if(G.t-G.relT[o]>=RELIC_HOLD&&!G.over){
        if(o===0||ally(0,o)&&(!G.dip||G.dip.coop)){G.winBy='relic';endGame(true)}else endGame(false,`${jo(nameOf(o),'이','가')} 유물 ${n}개를 ${RELIC_HOLD/60}분 동안 지켜 냈습니다.`);return}
    }else if(G.relT[o]!=null){delete G.relT[o];if(o===0)toast('유물을 잃어 유물 승리 시간이 멈췄습니다',true);else if(foe(0,o))toast(`${nameOf(o)}의 유물 승리를 막았습니다!`)}
  }
}
// items for the timer bar shared with the wonders
function relicBarHTML(){
  if(!G.relics||!G.relT||G.opt.relicWin===false)return[];
  return Object.keys(G.relT).map(Number).map(o=>{const left=Math.max(0,RELIC_HOLD-(G.t-G.relT[o]));
    return`<span class="${ally(0,o)?'mine':'foe'}"><i class="dot" style="background:${OWN[o].c}"></i>${nameOf(o)} · 유물 ${relicHold(o)}개 <b>${fmtT(left)}</b></span>`});
}
// AI: fetch nearby relics once a temple stands, walk idle carriers home
function aiRelics(o,army,tcc){
  if(!G.relics)return;
  const tem=G.blds.some(b=>b.owner===o&&b.type==='temple'&&!b.dead&&b.built>=1);if(!tem)return;
  for(const u of G.units)if(u.owner===o&&!u.dead&&u.relic&&u.state==='idle'&&!u.gar)relicHome(u);
  for(const r of G.relics){
    if(r.c!=null||r.in!=null)continue;
    if(G.units.some(u=>u.owner===o&&!u.dead&&u.relicGo===r.k))continue;
    if(Math.hypot(r.x-tcc.x,r.y-tcc.y)>MW*0.55*T)continue;
    let best=null,bd=1e9;
    for(const u of army){if(u.state!=='idle'||!canCarry(u)||UD[u.type].hero||u.relicGo)continue;const d=Math.hypot(u.x-r.x,u.y-r.y);if(d<bd){bd=d;best=u}}
    if(best){relicSend(best,r);return}
  }
}
// ---------- drawing ----------
const RELIC_IMG={};
function relicImg(k){let i=RELIC_IMG[k];if(!i){i=RELIC_IMG[k]=new Image();i.src=`art/relics/${k}.webp`}return i.complete&&i.naturalWidth?i:null}
function drawRelicAt(k,x,y,w,glow){
  if(glow){const a=0.25+0.15*Math.sin(performance.now()/300+x);ctx.fillStyle=`rgba(255,214,110,${a})`;ell(x,y,w*0.55,w*0.27);ctx.fill()}
  const im=relicImg(k);
  if(im){const h=w*im.height/im.width;ctx.drawImage(im,x-w/2,y-h+w*0.12,w,h)}
  else{ctx.fillStyle='#e8c25a';ctx.strokeStyle='#5a4214';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y-w*0.6);ctx.lineTo(x+w*0.3,y-w*0.3);ctx.lineTo(x,y);ctx.lineTo(x-w*0.3,y-w*0.3);ctx.closePath();ctx.fill();ctx.stroke()}
}
function drawRelic(r){const p=isoW(r.x,r.y);drawRelicAt(r.k,p.x,p.y,46,true)}
function drawTempleRelics(b){
  if(!G.relics)return;const a=isoT(b.tx,b.ty);let i=0;
  for(const r of G.relics){if(r.in!==b.id)continue;const u=0.45+i*0.55,v=b.h+0.15;drawRelicAt(r.k,a.x+32*(u-v),a.y+16*(u+v),26,false);i++}
}

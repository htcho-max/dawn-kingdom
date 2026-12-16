'use strict';
// ---------- utils ----------
const idx=(x,y)=>y*MW+x;
const inb=(x,y)=>x>=0&&y>=0&&x<MW&&y<MH;
let PO=-1; // owner whose gates count as open for the current walk query
let NAV=0; // 1 while moving a ship: only open water is walkable
const walk=(x,y)=>{if(!inb(x,y))return false;const b=G.block[idx(x,y)];if(NAV)return b===WATER;return!b||(b.type==='gate'&&b.owner===PO&&b.built>=1)};
const isShip=u=>!!(u&&u.kind==='unit'&&UD[u.type]&&UD[u.type].ship);
const walkPx=(x,y)=>walk(Math.floor(x/T),Math.floor(y/T));
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function rectDist(x,y,o){const x0=o.tx*T,y0=o.ty*T,x1=x0+o.w*T,y1=y0+o.h*T;return Math.hypot(Math.max(x0-x,0,x-x1),Math.max(y0-y,0,y-y1))}
function entDist(u,o){return o.kind==='unit'?Math.max(0,Math.hypot(o.x-u.x,o.y-u.y)-7):rectDist(u.x,u.y,o)}
function center(o){return o.kind==='unit'?{x:o.x,y:o.y}:{x:(o.tx+o.w/2)*T,y:(o.ty+o.h/2)*T}}
const rtOf=o=>o.kind==='res'?o.rt:'food';
const fmtT=s=>{s=Math.floor(s);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
function afford(o,c){const P=G.players[o];return Object.keys(c).every(k=>P[k]>=c[k])}
function pay(o,c){const P=G.players[o];for(const k in c)P[k]-=c[k]}
function lack(o,c){const P=G.players[o];for(const k in c)if(P[k]<c[k])return RNS[k]+' 부족합니다';return''}
function popOf(o){let n=0;for(const u of G.units)if(u.owner===o&&!u.dead)n++;return n}
const popMax=o=>POPMAX+(civIs(o,'china')?25:0)+(civIs(o,'egypt')&&G.blds.some(b=>b.owner===o&&b.type==='wonder'&&!b.dead&&b.built>=1)?25:0);
const techCost=(o,id)=>{const c=TD[id].cost;if(!civIs(o,'china'))return c;const r={};for(const k in c)r[k]=Math.round(c[k]*0.85);return r};
function capOf(o){let c=0;for(const b of G.blds)if(b.owner===o&&!b.dead&&b.built>=1&&BD[b.type].pop)c+=BD[b.type].pop;return Math.min(popMax(o),c)}

// ---------- stats with upgrades ----------
const PM=()=>({matk:0,patk:0,prng:0,arm:{vil:[0,0],inf:[0,0],arch:[0,0],cav:[0,0],siege:[0,0],trade:[0,0]},vilHp:0,vilSpd:1,carry:0,gw:1,gg:1,farm:0});
const mkPlayer=()=>({food:200,wood:200,gold:100,age:0,tech:new Set(),m:PM(),price:{food:100,wood:100}});
function atkOf(u){const D=UD[u.type],m=G.players[u.owner].m;if(D.cls==='vil'||D.cls==='siege')return D.atk+(u.buf&&u.buf.atk||0);const a=D.atk+(D.at==='p'?m.patk:m.matk)+(u.buf&&u.buf.atk||0)+(G.wfx&&G.wfx.greece&&G.wfx.greece.has(u.owner)?1:0);return u.eff&&u.eff.rushT>G.t?a*1.3:a}
const hgtAt=(x,y)=>G.hgt?G.hgt[idx(Math.max(0,Math.min(MW-1,Math.floor(x/T))),Math.max(0,Math.min(MH-1,Math.floor(y/T))))]:0;
function rangeOf(u){const D=UD[u.type];return D.at==='p'?D.range+G.players[u.owner].m.prng+(u.buf&&u.buf.rng||0)+(hgtAt(u.x,u.y)&&D.cls!=='siege'?1:0):D.range}
function rateOf(u){const D=UD[u.type];let r=u.eff&&u.eff.rapidT>G.t?D.rate*0.5:D.rate;if(D.cls==='inf'&&civIs(u.owner,'japan'))r*=0.83;return r}
function armOf(u){const D=UD[u.type],a=G.players[u.owner].m.arm[D.cls]||[0,0],b=(u.buf&&u.buf.arm||0)+(civIs(u.owner,'greece')&&(u.type==='hoplite'||lineBase(u.type)==='spearman')?2:0);return[D.arm[0]+a[0]+b,D.arm[1]+a[1]+b]}
function speedOf(u){const D=UD[u.type];let s=D.speed;if(D.cls==='vil')s*=G.players[u.owner].m.vilSpd;
  if(D.cls==='cav'&&civIs(u.owner,'mongol'))s*=1.15;
  if(u.buf&&u.buf.spd)s*=1+u.buf.spd;
  if(u.eff){if(u.eff.rushT>G.t)s*=1.3;if(u.eff.slowT>G.t)s*=0.5}
  if(u.relic)s*=0.85;
  return u.gspd?Math.min(s,u.gspd):s}
function capOfU(u){return UD[u.type].ship?15:CAP+G.players[u.owner].m.carry}
function calcDmg(src,tgt){
  if(src.kind==='bld'){const D=BD[src.type];return Math.max(1,D.atk.dmg+G.players[src.owner].m.patk+(civIs(src.owner,'stone')?1:0)-armOf(tgt)[1])}
  const D=UD[src.type];
  if(tgt.kind==='bld')return D.siege?D.siege:Math.max(1,atkOf(src)*D.bmul);
  const a=armOf(tgt),cls=UD[tgt.type].cls,d=Math.max(1,atkOf(src)-(D.at==='p'?a[1]:a[0]))+((D.bonus&&D.bonus[cls])||0);
  return hgtAt(src.x,src.y)>hgtAt(tgt.x,tgt.y)?Math.round(d*1.25):d;  // high ground
}
function queued(o,id){return G.blds.some(b=>b.owner===o&&!b.dead&&b.queue.includes(id))}
function techState(o,id){
  const P=G.players[o],D=TD[id];
  if(P.tech.has(id)||(D.ageUp&&P.age>=D.ageUp))return'done';
  if(D.need&&!P.tech.has(D.need))return'hidden';
  if(queued(o,id))return'queued';
  if(P.age<D.age)return'locked';
  if(D.req&&!D.req(o))return'req';
  return'ok';
}
// 문명의 시대: a new age turns each unit of an upgrade line into the next tier
function upgradeLines(o,age){
  const tier=t=>{const L=LINES[lineBase(t)];return L?L.at(Math.min(age,L.length-1))||t:t};let n=0;
  for(const u of G.units){if(u.owner!==o||u.dead)continue;const nt=tier(u.type);if(nt!==u.type){const r=u.hp/u.maxHp;u.type=nt;u.maxHp=UD[nt].hp;u.hp=Math.max(1,Math.round(UD[nt].hp*r));n++}}
  for(const b of G.blds)if(b.owner===o&&!b.dead)b.queue=b.queue.map(t=>UD[t]?tier(t):t);
  if(o===0&&n)setTimeout(()=>toast(`병사 ${n}명이 새 무기를 받았습니다`),400);
}
function applyTech(o,id){
  const P=G.players[o],m=P.m,D=TD[id];P.tech.add(id);
  if(D.ageUp&&LINES)upgradeLines(o,D.ageUp);
  if(D.ageUp){P.age=D.ageUp;P.ageT=P.ageT||[];P.ageT[P.age]=Math.round(G.t);if(o===0||G.np<=4)toast(o===0?AGE_N[P.age]+'에 들어섰습니다':nameOf(o)+'이 '+AGE_N[P.age]+'에 들어섰습니다',o!==0);if(o===0)play('ageup');if(o===0&&RULES==='civ'&&typeof ageScene==='function')ageScene(P.age);if(o===0)sigCache='';return}
  if(id==='loom'){m.vilHp+=15;for(const u of G.units)if(u.owner===o&&u.type==='villager'){u.maxHp+=15;u.hp+=15}}
  else if(id==='wheelbarrow'){m.vilSpd=1.1;m.carry+=3}
  else if(id==='doubleAxe')m.gw*=1.2;
  else if(id==='goldMining')m.gg*=1.2;
  else if(id==='horseCollar')m.farm+=75;
  else if(id==='forging'||id==='ironCasting')m.matk++;
  else if(id==='fletching'){m.patk++;m.prng++}
  else if(id==='bodkin')m.patk++;
  else if(id==='scaleMail'){m.arm.inf[0]++;m.arm.inf[1]++}
  else if(id==='scaleBarding'){m.arm.cav[0]++;m.arm.cav[1]++}
  else if(id==='paddedArcher'){m.arm.arch[0]++;m.arm.arch[1]++}
  if(o===0){toast(D.name+' 연구 완료');sigCache='';play('research')}
}

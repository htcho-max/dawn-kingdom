'use strict';
// ---------- heroes (문명의 시대) ----------
// A hero is a strong unit called from the town centre: one of each at a time, an aura for
// nearby friends, and one skill with a cooldown. A fallen hero can be called again after 90s.
const jo=(w,a,b)=>{const c=w.charCodeAt(w.length-1)-0xAC00;return w+(c>=0&&c<11172&&c%28?a:b)};
const HERO_COOL=90;
function heroState(o,t){
  if(G.units.some(u=>u.owner===o&&u.type===t&&!u.dead))return'alive';
  if(G.blds.some(b=>b.owner===o&&!b.dead&&b.queue.includes(t)))return'queued';
  const P=G.players[o];if(P.heroT&&P.heroT[t]>G.t)return'cool';
  return'ok';
}
const heroWait=(o,t)=>Math.max(0,Math.ceil(((G.players[o].heroT||{})[t]||0)-G.t));
function heroDown(u){
  const P=G.players[u.owner];P.heroT=P.heroT||{};P.heroT[u.type]=G.t+HERO_COOL;if(u.owner===0)G.heroLost0=true;
  const n=UD[u.type].name;
  if(u.owner===0)toast(jo(n,'이','가')+` 물러났습니다. ${HERO_COOL}초 뒤 마을회관에서 다시 부를 수 있습니다`,true);
  else if(visibleTo0(u))toast(nameOf(u.owner)+'의 영웅 '+jo(n,'을','를')+' 물리쳤습니다');
}
const effOn=(u,k)=>!!(u.eff&&u.eff[k]>G.t);
const hiddenUnit=u=>effOn(u,'hideT');
// every half second: auras, burning, and a hero's slow healing out of combat
function heroTick(dt){
  G.heroTk=(G.heroTk||0)-dt;if(G.heroTk>0)return;G.heroTk=0.5;
  for(const u of G.units)if(u.buf)u.buf=null;
  for(const h of G.units){
    if(h.dead||h.gar||!UD[h.type].hero)continue;
    const A=UD[h.type].aura;
    if(A)for(const u of G.units){
      if(u.dead||u.gar||u===h||u.owner!==h.owner||!(A.cls.includes('all')||A.cls.includes(UD[u.type].cls)))continue;
      if(Math.hypot(u.x-h.x,u.y-h.y)>6*T)continue;
      const b=u.buf||(u.buf={});for(const k of ['atk','rng','arm','spd'])if(A[k])b[k]=Math.max(b[k]||0,A[k]);
    }
    if(G.t-(h.hitG||-99)>6&&h.hp<h.maxHp)h.hp=Math.min(h.maxHp,h.hp+3);
  }
  // 이스라엘: five or more of the same kind standing together get +1 armour
  for(const u of G.units){if(u.dead||u.gar||!civIs(u.owner,'israel')||u.type==='villager')continue;let n=0;
    for(const v of G.units)if(v.owner===u.owner&&v.type===u.type&&!v.dead&&!v.gar&&Math.abs(v.x-u.x)<4*T&&Math.abs(v.y-u.y)<4*T&&++n>=5)break;
    if(n>=5){const b=u.buf||(u.buf={});b.arm=(b.arm||0)+1}}
  for(const u of G.units)if(!u.dead&&u.eff&&u.eff.burnT>G.t)damage(u,1.5,u.eff.burnSrc&&!u.eff.burnSrc.dead?u.eff.burnSrc:null);
}
function skillReady(h){return!!UD[h.type].skill&&(h.skT||0)<=G.t}
function useSkill(h){
  const D=UD[h.type],S=D.skill;if(!S||h.dead)return false;
  if(!skillReady(h)){if(h.owner===0)toast(`${S.name} 준비 중 (${Math.ceil(h.skT-G.t)}초)`,true);return false}
  h.skT=G.t+S.cd*(civIs(h.owner,'israel')?0.75:1);heroSay(h,1);
  const R=7*T,near=u=>!u.dead&&!u.gar&&Math.hypot(u.x-h.x,u.y-h.y)<=R,eff=u=>u.eff||(u.eff={});
  if(S.id==='salsu'){for(const e of G.units)if(foe(h.owner,e.owner)&&near(e)){const f=eff(e);f.slowT=G.t+10;f.burnT=G.t+6;f.burnSrc=h}}
  else if(S.id==='crane'){for(const u of G.units)if(u.owner===h.owner&&['arch','siege'].includes(UD[u.type].cls)&&near(u))eff(u).rapidT=G.t+10}
  else if(S.id==='gale'){for(const u of G.units)if(u.owner===h.owner&&UD[u.type].cls==='cav'&&near(u))eff(u).rushT=G.t+15}
  else if(S.id==='blade'){for(const e of G.units)if(foe(h.owner,e.owner)&&!e.dead&&!e.gar&&Math.hypot(e.x-h.x,e.y-h.y)<=2.2*T)damage(e,40,h)}
  else if(S.id==='nitou'){const f=eff(h);f.rapidT=G.t+8;f.rushT=G.t+8}
  else if(S.id==='thermo'){for(const u of G.units)if(u.owner===h.owner&&near(u))eff(u).guardT=G.t+15}
  else if(S.id==='convert'){let best=null,bd=R;for(const e of G.units){if(e.dead||e.gar||!foe(h.owner,e.owner)||UD[e.type].hero||UD[e.type].boss||UD[e.type].cls==='siege'||e.type==='gercart')continue;const d=Math.hypot(e.x-h.x,e.y-h.y);if(d<bd){bd=d;best=e}}
    if(!best){h.skT=G.t+5;if(h.owner===0)toast('가까이에 데려올 적이 없습니다',true);return false}
    const was=best.owner;best.owner=h.owner;stopU(best);G.stats[h.owner].kills++;G.stats[was].lost++;if(was===0||h.owner===0)toast(UD[best.type].name+(h.owner===0?'이(가) 우리 편이 되었습니다':'을(를) 빼앗겼습니다'),h.owner!==0)}
  else if(S.id==='sling'){const rank=e=>UD[e.type].hero||UD[e.type].boss?3:UD[e.type].cls==='siege'?2:UD[e.type].cls==='cav'?1:0;let best=null,bs=-1,bd=1e9;
    for(const e of G.units){if(e.dead||e.gar||!foe(h.owner,e.owner))continue;const d=Math.hypot(e.x-h.x,e.y-h.y);if(d>8*T)continue;const r=rank(e);if(r>bs||(r===bs&&d<bd)){bs=r;bd=d;best=e}}
    if(!best){h.skT=G.t+5;if(h.owner===0)toast('물맷돌을 던질 적이 없습니다',true);return false}
    G.proj.push({x0:h.x,y0:h.y,z0:14,x1:best.x,y1:best.y,z1:10,t:0,d:bd/500,stone:true});damage(best,200,h)}
  else if(S.id==='jericho'){let n=0;for(const b of G.blds)if(!b.dead&&foe(h.owner,b.owner)&&rectDist(h.x,h.y,b)<=R){damage(b,b.type==='wall'||b.type==='gate'?1000:500,h);n++}
    if(!n){h.skT=G.t+5;if(h.owner===0)toast('가까이에 무너뜨릴 적 건물이 없습니다',true);return false}}
  else if(S.id==='eastwind'){const pts=[];for(const e of G.units)if(!e.dead&&!e.gar&&foe(h.owner,e.owner)&&Math.hypot(e.x-h.x,e.y-h.y)<=9*T)pts.push(center(e));
    for(const b of G.blds)if(!b.dead&&foe(h.owner,b.owner)&&rectDist(h.x,h.y,b)<=9*T)pts.push(center(b));
    if(!pts.length){h.skT=G.t+5;if(h.owner===0)toast('불길을 보낼 적이 없습니다',true);return false}
    let c=pts[0],bn=0;for(const p of pts){let n=0;for(const q of pts)if(Math.hypot(q.x-p.x,q.y-p.y)<3*T)n++;if(n>bn){bn=n;c=p}}
    for(const e of G.units)if(!e.dead&&!e.gar&&foe(h.owner,e.owner)&&Math.hypot(e.x-c.x,e.y-c.y)<3*T){damage(e,25,h);const f=eff(e);f.burnT=G.t+5;f.burnSrc=h}
    for(const b of G.blds)if(!b.dead&&foe(h.owner,b.owner)&&rectDist(c.x,c.y,b)<3*T)damage(b,150,h);
    for(let i=0;i<24;i++)G.fx.push({x:c.x+(Math.random()-.5)*5*T,y:c.y+(Math.random()-.5)*5*T,z:6,vz:20+Math.random()*20,t:1.6,l:1.6,smoke:true});
    G.fx.push({x:c.x,y:c.y,ring:true,t:1.2,l:1.2,r:3*T,c:'#ff7a3d'})}
  else if(S.id==='flank'){for(const u of G.units)if(u.owner===h.owner&&UD[u.type].cls==='cav'&&near(u))eff(u).hideT=G.t+20}
  G.fx.push({x:h.x,y:h.y,ring:true,t:1.2,l:1.2,r:R,c:S.id==='salsu'?'#7ec8ff':'#ffd34d'});
  if(h.owner===0||visibleTo0(h)){toast(`${D.name} — ${S.name}!`);play('research')}
  return true;
}
// AI: call heroes when the age allows, use the skill in a crowd, pull back when hurt
function aiHeroCall(o,tc,saving){
  const C=civOf(o);if(!C||!C.heroes||(G.ais[o]&&G.ais[o].noHero))return false;
  const P=G.players[o];
  for(const t of C.heroes){if(UD[t].age>P.age||heroState(o,t)!=='ok'||saving)continue;
    if(afford(o,UD[t].cost)&&tc.queue.length<3){queueItem(tc,t);return false}
    return true} // keep resources for this hero
  return false;
}
function aiHeroes(o,tc,tcc,vis){
  for(const h of G.units){
    if(h.owner!==o||h.dead||h.gar||!UD[h.type].hero)continue;
    if(h.hp<h.maxHp*0.3&&Math.hypot(h.x-tcc.x,h.y-tcc.y)>8*T){if(h.state!=='move')cmdMove(h,tcc.x,tcc.y);continue}
    if(!skillReady(h))continue;
    const foes=vis.filter(e=>Math.hypot(e.x-h.x,e.y-h.y)<6*T).length;
    if(foes>=4)useSkill(h);
  }
}

// ---------- a big moment: a beam of light on the map, a card and a fanfare for my own ----------
function celebrate(x,y,owner,card){
  G.fx.push({beam:true,x,y,t:7,l:7,c:OWN[owner].c});
  for(let i=0;i<40;i++){const a=Math.random()*7,s=10+Math.random()*40;G.fx.push({x,y,z:10+Math.random()*60,vz:40+Math.random()*90,g:60,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:2+Math.random()*1.5,c:Math.random()<.6?'#ffe08a':'#fff6d8'})}
  if(owner===0&&card){play('fanfare');
    let el=document.getElementById('agescene');
    if(!el){el=document.createElement('div');el.id='agescene';el.setAttribute('role','status');document.body.appendChild(el)}
    el.innerHTML=card;el.className='show big';el.onclick=()=>{el.className=''};clearTimeout(el._t);el._t=setTimeout(()=>{el.className=''},6000)}
  else play('ageup',x,y);
}
// ---------- wonders: civilization effects and the five-minute victory ----------
const WONDER_HOLD=300;
function wonderTick(dt){
  G.wonTk=(G.wonTk||0)-dt;if(G.wonTk>0)return;G.wonTk=0.5;codexTick();
  const ws=G.blds.filter(b=>b.type==='wonder'&&!b.dead&&b.built>=1);
  G.wfx={};for(const w of ws){const c=G.players[w.owner].civ;if(c)(G.wfx[c]=G.wfx[c]||new Set()).add(w.owner)}
  for(const w of ws){
    if(!w.wT){w.wT=G.t;const wk=(civOf(w.owner)||{}).wonder,n=WONDER_NAME[wk]||'불가사의',cc0=center(w);
      celebrate(cc0.x,cc0.y,w.owner,`<img class="obj" src="art/wonders/${wk}.webp" alt=""><b>${n} 완성!</b><span>${WONDER_FX[G.players[w.owner].civ]||''}${G.opt.wonderWin!==false?` · ${WONDER_HOLD/60}분 동안 지키면 승리합니다`:''}</span>`);
      if(w.owner!==0)toast(`${nameOf(w.owner)}이 ${jo(n,'을','를')} 완성했습니다${G.opt.wonderWin!==false?` — ${WONDER_HOLD/60}분 안에 무너뜨리세요`:''}`,foe(0,w.owner))}
    const c=G.players[w.owner].civ,cc=center(w);
    if(c==='japan'||c==='israel')for(const u of G.units){if(u.owner!==w.owner||u.dead||u.gar||Math.hypot(u.x-cc.x,u.y-cc.y)>10*T)continue;
      if(c==='japan'){const b=u.buf||(u.buf={});b.arm=Math.max(b.arm||0,2)}else if(u.hp<u.maxHp)u.hp=Math.min(u.maxHp,u.hp+1)}
    if(G.opt.wonderWin!==false&&G.t-w.wT>=WONDER_HOLD&&!G.over){
      const n=WONDER_NAME[(civOf(w.owner)||{}).wonder]||'불가사의';
      if(w.owner===0||ally(0,w.owner)&&(!G.dip||G.dip.coop)){G.winBy='wonder';endGame(true)}else endGame(false,`${nameOf(w.owner)}이 ${jo(n,'을','를')} ${WONDER_HOLD/60}분 동안 지켜 냈습니다.`);return}
  }
  renderWonderBar(ws);
}
function renderWonderBar(ws){
  let el=document.getElementById('wbar');
  const items=(G.opt.wonderWin===false?[]:ws).map(w=>{const left=Math.max(0,WONDER_HOLD-(G.t-w.wT)),n=WONDER_NAME[(civOf(w.owner)||{}).wonder]||'불가사의';
    return`<span class="${ally(0,w.owner)?'mine':'foe'}"><i class="dot" style="background:${OWN[w.owner].c}"></i>${nameOf(w.owner)} · ${n} <b>${fmtT(left)}</b></span>`}).concat(relicBarHTML());
  if(!items.length){if(el)el.hidden=true;return}
  if(!el){el=document.createElement('div');el.id='wbar';el.setAttribute('role','status');document.body.appendChild(el)}
  el.hidden=false;el.style.top=(topH+8)+'px';
  el.innerHTML=items.join('');
}
// ---------- 몽골 게르: fold the town centre into a cart and set it up elsewhere ----------
function foldGer(b){
  if(b.type!=='tc'||!civIs(b.owner,'mongol')||b.built<1||b.queue.length||b.garrison.length){if(b.owner===0)toast('대기열과 주둔을 비워야 접을 수 있습니다',true);return null}
  const c=center(b),r=b.hp/b.maxHp;b.dead=true;occupy(b,false);
  const u=spawnUnit('gercart',b.owner,c.x,c.y+T);u.hp=Math.max(1,Math.round(u.maxHp*r));
  if(b.owner===0){selectArr([u]);toast('게르를 접었습니다. 원하는 곳으로 옮겨 펼치세요')}
  return u;
}
function unfoldGer(u){
  const tx=Math.round(u.x/T-1.5),ty=Math.round(u.y/T-1.5);
  for(let r=0;r<4;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
    if(Math.max(Math.abs(dx),Math.abs(dy))!==r||!canPlace('tc',tx+dx,ty+dy,u.owner,false))continue;
    const r0=u.hp/u.maxHp,b=placeBld('tc',u.owner,tx+dx,ty+dy,true);b.hp=Math.max(1,Math.round(b.maxHp*r0));u.dead=true;
    if(u.owner===0){selectArr([b]);toast('게르를 펼쳤습니다')}
    return b}
  if(u.owner===0)toast('펼칠 자리가 없습니다. 넓은 곳으로 옮기세요',true);
  return null;
}

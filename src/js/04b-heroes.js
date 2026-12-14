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
  const P=G.players[u.owner];P.heroT=P.heroT||{};P.heroT[u.type]=G.t+HERO_COOL;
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
      if(u.dead||u.gar||u===h||u.owner!==h.owner||!A.cls.includes(UD[u.type].cls))continue;
      if(Math.hypot(u.x-h.x,u.y-h.y)>6*T)continue;
      const b=u.buf||(u.buf={});for(const k of ['atk','rng','arm','spd'])if(A[k])b[k]=Math.max(b[k]||0,A[k]);
    }
    if(G.t-(h.hitG||-99)>6&&h.hp<h.maxHp)h.hp=Math.min(h.maxHp,h.hp+3);
  }
  for(const u of G.units)if(!u.dead&&u.eff&&u.eff.burnT>G.t)damage(u,1.5,u.eff.burnSrc&&!u.eff.burnSrc.dead?u.eff.burnSrc:null);
}
function skillReady(h){return!!UD[h.type].skill&&(h.skT||0)<=G.t}
function useSkill(h){
  const D=UD[h.type],S=D.skill;if(!S||h.dead)return false;
  if(!skillReady(h)){if(h.owner===0)toast(`${S.name} 준비 중 (${Math.ceil(h.skT-G.t)}초)`,true);return false}
  h.skT=G.t+S.cd;
  const R=7*T,near=u=>!u.dead&&!u.gar&&Math.hypot(u.x-h.x,u.y-h.y)<=R,eff=u=>u.eff||(u.eff={});
  if(S.id==='salsu'){for(const e of G.units)if(foe(h.owner,e.owner)&&near(e)){const f=eff(e);f.slowT=G.t+10;f.burnT=G.t+6;f.burnSrc=h}}
  else if(S.id==='crane'){for(const u of G.units)if(u.owner===h.owner&&['arch','siege'].includes(UD[u.type].cls)&&near(u))eff(u).rapidT=G.t+10}
  else if(S.id==='gale'){for(const u of G.units)if(u.owner===h.owner&&UD[u.type].cls==='cav'&&near(u))eff(u).rushT=G.t+15}
  else if(S.id==='flank'){for(const u of G.units)if(u.owner===h.owner&&UD[u.type].cls==='cav'&&near(u))eff(u).hideT=G.t+20}
  G.fx.push({x:h.x,y:h.y,ring:true,t:1.2,l:1.2,r:R,c:S.id==='salsu'?'#7ec8ff':'#ffd34d'});
  if(h.owner===0||visibleTo0(h)){toast(`${D.name} — ${S.name}!`);play('research')}
  return true;
}
// AI: call heroes when the age allows, use the skill in a crowd, pull back when hurt
function aiHeroCall(o,tc,saving){
  const C=civOf(o);if(!C||!C.heroes)return false;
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

'use strict';
// ---------- 문명의 시대: diplomacy ----------
// Every pair of tribes has one relation score (-100..100) and a state: 'peace' | 'war' | 'ally'.
// Border friction, a warlike temperament, infamy from conquest and wonder building push scores down;
// trade, gifts and a common enemy push them up. AIs warn, then declare war, offer peace and form alliances.
const DIP_MOOD={mongol:0.75,japan:0.6,greece:0.5,israel:0.45,china:0.4,korea:0.35,egypt:0.25};
const DIP_STEP=2,DIP_GRACE=240,DIP_WHY=['국경 다툼','호전적 성향','침략으로 쌓인 악명','불가사의 경계','교역','공동의 적','선물'];
const relBand=v=>v>=60?{n:'아주 좋음',f:'😄',c:'#6fc26b'}:v>=20?{n:'우호',f:'🙂',c:'#a6d36b'}:v>-20?{n:'중립',f:'😐',c:'#d3c36b'}:v>-60?{n:'긴장',f:'😠',c:'#e3934f'}:{n:'적대',f:'😡',c:'#e45b4f'};
const moodName=m=>m===null||m===undefined?'':m>=0.62?'호전적':m<=0.38?'평화적':'보통';
const dipName=o=>{if(o===0)return'우리';const c=civOf(o);if(!c)return nameOf(o);const n=c.short||c.name;return G.players.some((P,i)=>i!==o&&P.civ===G.players[o].civ)?OWN[o].name.split(' ')[0]+' '+n:n};
const DST_N={war:'전쟁 중',peace:'평화',ally:'동맹'};
function dipInit(opt,np){
  if(!LINES||opt.dip==='off'||opt.scn&&opt.dip!=='on'||!G.team.every(t=>t>=100))return null;
  const M=v=>Array.from({length:np},()=>Array(np).fill(v));
  const mood=G.players.map((P,i)=>i?Math.max(0.05,Math.min(0.95,(DIP_MOOD[P.civ]??0.5)+(Math.random()-.5)*0.5)):null);
  {let k=1;for(let i=2;i<np;i++)if(mood[i]>mood[k])k=i;if(mood[k]<0.65)mood[k]=+(0.65+Math.random()*0.2).toFixed(2)} // at least one hawk
  const rel=M(0);for(let a=0;a<np;a++)for(let b=a+1;b<np;b++)rel[a][b]=rel[b][a]=Math.round(Math.random()*16-8);
  return{rel,st:M('peace'),since:M(0),warn:M(0),agg:M(0),why:Array.from({length:np},()=>Array.from({length:np},()=>Array(DIP_WHY.length).fill(0))),
    mood:mood.map(m=>m===null?null:+m.toFixed(2)),inf:Array(np).fill(0),gift:Array(np).fill(0),offers:[],wseen:{},coop:opt.dip==='coop',acc:0,final:0};
}
const dipOn=()=>!!(G&&G.dip);
function relAdd(a,b,v,k){
  const D=G.dip;if(a===b)return;
  D.rel[a][b]=D.rel[b][a]=Math.max(-100,Math.min(100,D.rel[a][b]+v));
  if(k!==undefined){D.why[a][b][k]+=v;D.why[b][a][k]+=v}
}
const dipAlive=o=>!G.players[o].out;
function dipStrength(o){let s=0;for(const u of G.units)if(u.owner===o&&!u.dead&&!u.gar&&u.type!=='villager')s+=aiPow(u);return s}
function dipWars(o){let n=0;for(let p=0;p<G.np;p++)if(p!==o&&dipAlive(p)&&G.dip.st[o][p]==='war')n++;return n}
function dipNews(msg,bad,me){toast(msg,bad);if(me)play(bad?'alert':'cmd');const L=G.dip.log||(G.dip.log=[]);L.unshift([Math.round(G.t),msg,bad?1:0]);if(L.length>10)L.pop()}

// ---- state changes ----
function setDst(a,b,s){const D=G.dip;D.st[a][b]=D.st[b][a]=s;D.since[a][b]=D.since[b][a]=G.t;D.warn[a][b]=D.warn[b][a]=0;D.offers=D.offers.filter(f=>!(f.from===a&&b===0||f.from===b&&a===0))}
function declareWar(a,b,why,pact){
  const D=G.dip;if(D.st[a][b]==='war')return;
  const unprovoked=D.rel[a][b]>-20&&!pact&&why!=='wonder'&&why!=='relic'&&why!=='final';
  setDst(a,b,'war');D.agg[a][b]=1;D.agg[b][a]=0;relAdd(a,b,-15);
  if(why!=='final'&&!pact)D.inf[a]+=unprovoked?10:3;
  const txt={border:'국경 다툼 끝에',mood:'세력을 넓히려고',infamy:'침략을 막으려고',wonder:'불가사의를 막으려고',relic:'유물을 되찾으려고',pact:'동맹을 지키려고',player:'',final:''}[why]||'';
  if(why!=='final')dipNews(`⚔ ${jo(dipName(a),'이','가')} ${txt?txt+' ':''}${dipName(b)}에게 전쟁을 선포했습니다`,b===0,a===0||b===0);
  for(const p of [a,b])if(p&&G.ais[p]){const ai=G.ais[p],q=p===a?b:a;ai.waveAt=Math.min(ai.waveAt,G.t+(p===a?20:60));ai.kb=ai.kb||{};for(const x of G.blds)if(!x.dead&&x.owner===q&&x.type==='tc')ai.kb[x.id]=1}
  if(why==='final')return;
  // defensive alliances: b's allies answer the attack
  for(let c=0;c<G.np;c++){if(c===a||c===b||!dipAlive(c)||D.st[c][b]!=='ally'||D.st[c][a]==='war')continue;
    if(D.st[c][a]==='ally'){setDst(c,a,'peace');if(c===0||a===0)dipNews(`${jo(dipName(c),'과','와')} ${dipName(a)}의 동맹이 깨졌습니다`,false,true)}
    if(c===0){dipNews(`동맹 ${jo(dipName(b),'이','가')} 공격받았습니다. 도우려면 외교 창에서 ${dipName(a)}에게 전쟁을 선포하세요`,false,true);continue}
    declareWar(c,a,'pact',true)}
}
function makePeace(a,b){setDst(a,b,'peace');const D=G.dip;D.rel[a][b]=D.rel[b][a]=Math.max(D.rel[a][b],-25);dipNews(`🕊 ${jo(dipName(a),'과','와')} ${jo(dipName(b),'이','가')} 평화를 맺었습니다`,false,a===0||b===0)}
function makeAlly(a,b){setDst(a,b,'ally');const D=G.dip;D.rel[a][b]=D.rel[b][a]=Math.max(D.rel[a][b],60);dipNews(`🤝 ${jo(dipName(a),'과','와')} ${jo(dipName(b),'이','가')} 동맹을 맺었습니다`,false,a===0||b===0)}
function breakAlly(a,b){setDst(a,b,'peace');dipNews(`${jo(dipName(a),'과','와')} ${dipName(b)}의 동맹이 끝났습니다`,b===0,a===0||b===0)}
function dipOffer(from,kind){const D=G.dip;if(D.offers.some(f=>f.from===from&&f.kind===kind))return;D.offers.push({from,kind,t:G.t});
  dipNews(kind==='ally'?`${jo(dipName(from),'이','가')} 동맹을 제안합니다 — 외교 창에서 답하세요`:`${jo(dipName(from),'이','가')} 평화를 제안합니다 — 외교 창에서 답하세요`,false,true)}

// ---- hooks from the simulation ----
function dipKill(o,by){ // infamy for conquest; much less when hitting back at an aggressor
  const D=G.dip;if(by===undefined||o.owner===undefined||by===o.owner)return;
  let w=o.kind==='bld'?(o.type==='tc'?20:o.type==='wonder'?4:o.type==='house'||o.type==='farm'?0.5:1.5):(o.type==='villager'?0.4:0);
  if(D.agg[o.owner][by])w*=0.3;D.inf[by]+=w;
}
function dipTrade(o,p){if(!dipOn()||o===p||p===undefined)return;relAdd(o,p,1.2,4)}

// ---- every 2 s ----
function dipTick(dt){
  const D=G.dip;if(!D||G.over)return;
  if(D.final&&G.t>=D.final){D.final=-1;for(let a=0;a<G.np;a++)for(let b=a+1;b<G.np;b++)if(dipAlive(a)&&dipAlive(b))declareWar(a,b,'final');
    dipNews('⚔ 동맹이 끝났습니다. 마지막 대결 — 끝까지 남는 문명이 이깁니다!',true,true)}
  D.acc+=dt;if(D.acc<DIP_STEP)return;D.acc-=DIP_STEP;
  const np=G.np;
  const B=Array.from({length:np},()=>[]);for(const b of G.blds)if(!b.dead&&b.owner!==undefined)B[b.owner].push(b);
  // wonders: a new foundation is announced to everyone
  const won=Array(np).fill(0);
  for(const b of G.blds){if(b.dead||b.type!=='wonder')continue;
    if(!D.wseen[b.id]&&b.built>0.02){D.wseen[b.id]=1;const n=WONDER_NAME[wonderOf(b.owner)]||'불가사의';
      dipNews(b.owner===0?`${n} 착공! 다른 문명들이 경계하기 시작합니다. 성벽과 군대로 지키세요`:`${jo(dipName(b.owner),'이','가')} ${jo(n,'을','를')} 짓기 시작했습니다 — 문명들이 경계합니다`,b.owner!==0,true);
      for(let p=0;p<np;p++)if(p!==b.owner){relAdd(p,b.owner,D.st[p][b.owner]==='ally'?-4:-10,3);if(G.ais[p]){G.ais[p].kb=G.ais[p].kb||{};G.ais[p].kb[b.id]=1}}}
    if(b.built>0.02)won[b.owner]=Math.max(won[b.owner],b.built>=1?(G.opt.wonderWin!==false?2:1.2):1)}
  const relw=Array(np).fill(false);
  if(G.relics&&G.opt.relicWin!==false)for(let p=0;p<np;p++){const n=relicHold(p);if(n>=RELIC_NEED-1){const v=G.relT&&G.relT[p]!=null?2:1;if(v>won[p]){won[p]=v;relw[p]=true}}}
  // border pressure: buildings close to each other, soldiers inside someone else's land
  const tooClose=Array.from({length:np},()=>Array(np).fill(0));
  for(let a=0;a<np;a++)for(let b=a+1;b<np;b++){if(!dipAlive(a)||!dipAlive(b))continue;let n=0;
    for(const x of B[a]){const cx=x.tx+x.w/2,cy=x.ty+x.h/2;for(const y of B[b])if(Math.hypot(cx-y.tx-y.w/2,cy-y.ty-y.h/2)<10){n++;break}}
    for(const y of B[b]){const cx=y.tx+y.w/2,cy=y.ty+y.h/2;for(const x of B[a])if(Math.hypot(cx-x.tx-x.w/2,cy-x.ty-x.h/2)<10){n++;break}}
    tooClose[a][b]=tooClose[b][a]=n}
  const tres=Array.from({length:np},()=>Array(np).fill(0));
  for(const u of G.units){if(u.dead||u.gar)continue;const U=UD[u.type];if(U.noAtk||u.type==='villager'||u.type==='scout')continue;
    for(let c=0;c<np;c++){if(c===u.owner||D.st[u.owner][c]!=='peace')continue;if(B[c].some(b=>b.type!=='farm'&&rectDist(u.x,u.y,b)<7*T)){tres[u.owner][c]++;break}}}
  for(let a=0;a<np;a++)for(let b=a+1;b<np;b++){
    if(!dipAlive(a)||!dipAlive(b))continue;const s=D.st[a][b];
    for(const w of [D.why[a][b],D.why[b][a]])for(let k=0;k<w.length;k++)w[k]*=0.985;
    if(s!=='war'){
      relAdd(a,b,-0.035*Math.min(10,tooClose[a][b])-0.12*Math.min(8,tres[a][b]+tres[b][a]),0);
      if(G.t>DIP_GRACE){const m=Math.max(D.mood[a]??0,D.mood[b]??0);relAdd(a,b,-0.16*m*m*1.6,1)}
      // infamy: peaceful tribes dislike conquerors most
      for(const [x,y] of [[a,b],[b,a]])if(D.mood[x]!==null&&D.inf[y]>1)relAdd(x,y,-D.inf[y]*0.006*(1.3-D.mood[x])*(s==='ally'?0.5:1),2);
      for(const [x,y] of [[a,b],[b,a]])if(won[y])relAdd(x,y,-(s==='ally'?0.12:0.35)*won[y],3);
      if(s==='ally')relAdd(a,b,0.06);
    }else if(D.rel[a][b]<-45||G.t-D.since[a][b]>180&&D.rel[a][b]<-30)relAdd(a,b,0.15); // war weariness
    for(let c=0;c<np;c++)if(c!==a&&c!==b&&dipAlive(c)&&D.st[a][c]==='war'&&D.st[b][c]==='war')relAdd(a,b,0.25,5);
  }
  for(let o=0;o<np;o++){D.inf[o]*=0.994;D.gift[o]*=0.985}
  D.offers=D.offers.filter(f=>G.t-f.t<90&&dipAlive(f.from)&&(f.kind==='ally'?D.st[0][f.from]==='peace':D.st[0][f.from]==='war'));
  // AI decisions
  for(let x=1;x<np;x++){if(!dipAlive(x))continue;const m=D.mood[x];
    for(let y=0;y<np;y++){if(y===x||!dipAlive(y))continue;const r=D.rel[x][y],s=D.st[x][y],warAt=-35-(1-m)*35;
      if(s==='peace'){
        if(won[y]>=2&&r<0){declareWar(x,y,relw[y]?'relic':'wonder');continue}
        if(r<warAt+15&&!D.warn[x][y]){D.warn[x][y]=G.t;if(y===0)dipNews(`${dipName(x)}: "${dipWhyTop(x,y)==='국경 다툼'?'국경에서 물러나라!':dipWhyTop(x,y)==='불가사의 경계'?'불가사의 공사를 멈춰라!':dipWhyTop(x,y)==='침략으로 쌓인 악명'?'더 이상의 침략은 두고 보지 않겠다!':'우리의 인내심도 끝이 있다!'}" — 관계 ${relBand(r).n}`,true,true)}
        else if(D.warn[x][y]&&r>warAt+25)D.warn[x][y]=0;
        if(r<warAt&&D.warn[x][y]&&G.t-D.warn[x][y]>=30&&dipWars(x)<(m>0.6?2:1)){const k=dipWhyTop(x,y);declareWar(x,y,k==='국경 다툼'?'border':k==='침략으로 쌓인 악명'?'infamy':k==='불가사의 경계'?'wonder':'mood');continue}
        if(r>=60&&G.t-D.since[x][y]>=90){if(y===0)dipOffer(x,'ally');else if(x<y)makeAlly(x,y)}
      }else if(s==='ally'){if(r<15)breakAlly(x,y)}
      else if(s==='war'&&G.t-D.since[x][y]>=150){
        const tired=r>-40||dipStrength(x)<dipStrength(y)*0.5;
        if(tired){if(y===0)dipOffer(x,'peace');else if(x<y||D.rel[y][x]>-50)makePeace(x,y)}}
    }}
}
function dipWhyTop(a,b){const w=G.dip.why[a][b];let k=-1,v=-0.5;for(let i=0;i<w.length;i++)if(w[i]<v){v=w[i];k=i}return k<0?'':DIP_WHY[k]}
function dipReasons(a,b){const w=G.dip.why[a][b];return w.map((v,i)=>[v,i]).filter(([v])=>Math.abs(v)>=2).sort((p,q)=>Math.abs(q[0])-Math.abs(p[0])).slice(0,3).map(([v,i])=>`<span class="${v<0?'neg':'pos'}">${DIP_WHY[i]} ${v<0?'▼':'▲'}</span>`).join('')}

// ---- victory with diplomacy: one winner unless shared victory is on ----
function dipCheckWin(){
  const D=G.dip,rest=[];for(let o=1;o<G.np;o++)if(dipAlive(o))rest.push(o);
  if(!rest.length){endGame(true);return}
  if(rest.every(o=>D.st[0][o]==='ally')){
    if(D.coop){endGame(true);return}
    if(D.final<=0){D.final=G.t+30;dipNews('남은 문명은 모두 동맹입니다. 30초 뒤 동맹이 끝나고 마지막 대결이 시작됩니다',true,true)}}
}

// ---- player actions ----
function dipAct(kind,o){
  const D=G.dip,P=G.players[0],r=D.rel[0][o],s=D.st[0][o];
  if(kind==='gift'){const g=P.gold>=100?{gold:100}:{food:200};if(!afford(0,g)){toast('선물할 금 100 또는 식량 200이 필요합니다',true);return}
    pay(0,g);const gp=G.players[o];for(const k in g)gp[k]+=g[k];const v=Math.max(3,12-D.gift[o]*3);D.gift[o]+=1;relAdd(0,o,v,6);toast(`${dipName(o)}에게 선물을 보냈습니다 (관계 +${Math.round(v)})`);play('coin')}
  else if(kind==='ally'){if(s!=='peace')return;if(r>=50&&D.mood[o]<0.85)makeAlly(0,o);else toast(`${dipName(o)}: "아직은 믿을 수 없습니다." (관계 50 이상 필요, 지금 ${Math.round(r)})`,true)}
  else if(kind==='unally'){if(s!=='ally')return;breakAlly(0,o);relAdd(0,o,-15);D.inf[0]+=4}
  else if(kind==='war'){if(s==='war')return;if(s==='ally')breakAlly(0,o);declareWar(0,o,'player')}
  else if(kind==='peace'){if(s!=='war')return;const ok=G.t-D.since[0][o]>=90&&(r>-55||dipStrength(o)<dipStrength(0)*0.6);
    if(ok)makePeace(0,o);else toast(`${dipName(o)}: "평화는 아직 이르다." (전쟁 90초 뒤, 관계가 나아지거나 상대가 약해지면 받아들입니다)`,true)}
  else if(kind==='yes'||kind==='no'){const f=D.offers.find(f=>f.from===o);if(!f)return;D.offers=D.offers.filter(x=>x!==f);
    if(kind==='yes'){if(f.kind==='ally')makeAlly(0,o);else makePeace(0,o)}else{relAdd(0,o,-5);toast(`${dipName(o)}의 제안을 거절했습니다`)}}
  dipRender(true);
}

// ---- diplomacy window ----
let dipOpen=false;
function dipToggle(v){dipOpen=v===undefined?!dipOpen:v;const w=document.getElementById('dipwin');if(!w)return;w.hidden=!dipOpen;
  if(dipOpen){if(G)G.sawDip=1;const t=$('#top').offsetHeight+6,p=$('#panel').offsetHeight;w.style.top=t+'px';w.style.maxHeight=Math.max(220,innerHeight-t-p-8)+'px';dipRender(true)}}
let dipSig='',dipArm={o:-1,t:0};
function dipRender(force){
  const btn=document.getElementById('b-dip');if(!btn)return;
  if(!dipOn()){btn.hidden=true;dipToggle(false);return}
  btn.hidden=false;const D=G.dip;
  const wars=[];for(let o=1;o<G.np;o++)if(dipAlive(o)&&D.st[0][o]==='war')wars.push(o);
  btn.classList.toggle('alert',D.offers.length>0);btn.classList.toggle('war',wars.length>0);
  document.getElementById('dip-n').textContent=D.offers.length?'!':wars.length?'⚔'+wars.length:'';
  if(!dipOpen)return;
  const w=document.getElementById('dipwin');
  const sig=JSON.stringify([D.rel[0].map(Math.round),D.st,D.offers.length,Math.round(D.inf[0]),(D.log||[]).length&&D.log[0][0],G.players.map(P=>P.out),D.mood,Math.floor(G.t/3)]);
  if(!force&&sig===dipSig)return;dipSig=sig;
  const infN=v=>v<8?'낮음':v<25?'보통':v<50?'높음':'아주 높음';
  const rows=[];
  for(let o=1;o<G.np;o++){const P=G.players[o],c=civOf(o),r=D.rel[0][o],s=D.st[0][o],b=relBand(r),f=D.offers.find(f=>f.from===o);
    if(P.out){rows.push(`<div class="dr out"><i class="dot" style="background:${OWN[o].c}"></i><b>${nameOf(o)}</b> · ${c?c.name:''} <span class="ds">멸망</span></div>`);continue}
    const others=[];for(let p=1;p<G.np;p++)if(p!==o&&dipAlive(p)&&D.st[o][p]!=='peace')others.push(`<span class="${D.st[o][p]}">${jo(dipName(p),'과','와')} ${DST_N[D.st[o][p]]}</span>`);
    rows.push(`<div class="dr ${s}"><div class="dh">${c?`<img src="art/emblems/${c.emblem}.webp" alt="">`:''}<div><b><i class="dot" style="background:${OWN[o].c}"></i>${nameOf(o)} · ${c?c.name:''}</b>
      <small>성향 ${moodName(D.mood[o])} · 악명 ${infN(D.inf[o])}</small></div><span class="ds ${s}">${DST_N[s]}</span></div>
      <div class="rel"><span class="face" aria-hidden="true">${b.f}</span><span class="bar"><i style="left:${(r+100)/2}%;background:${b.c}"></i></span><span class="rn">${b.n} ${Math.round(r)}</span></div>
      <div class="why">${dipReasons(0,o)||'<span>특별한 일 없음</span>'}${others.join('')}</div>
      <div class="acts">${f?`<b class="offer">${f.kind==='ally'?'동맹 제안':'평화 제안'}이 왔습니다</b><button class="tb" data-d="yes" data-o="${o}">받아들이기</button><button class="tb" data-d="no" data-o="${o}">거절</button>`:''}
      <button class="tb" data-d="gift" data-o="${o}" title="금 100(없으면 식량 200)을 보내 관계를 올립니다">선물</button>
      ${s==='peace'?`<button class="tb" data-d="ally" data-o="${o}" title="관계 50 이상이면 받아들입니다">동맹 제안</button>${dipArm.o===o&&performance.now()-dipArm.t<5000?`<button class="tb bad" data-d="war!" data-o="${o}">정말 선포할까요?</button>`:`<button class="tb bad" data-d="war" data-o="${o}">전쟁 선포</button>`}`:''}
      ${s==='ally'?`<button class="tb" data-d="unally" data-o="${o}">동맹 끝내기</button>`:''}
      ${s==='war'?`<button class="tb" data-d="peace" data-o="${o}">평화 제안</button>`:''}</div></div>`)}
  w.innerHTML=`<div class="dtop"><h3>외교</h3><span class="sub">내 악명 <b>${infN(D.inf[0])}</b> · ${D.coop?'동맹 함께 승리':'끝까지 남는 문명이 승리'}</span><button class="tb" id="dip-x" aria-label="닫기">✕</button></div>
    ${(D.log||[]).length?`<div class="dlog"><b>최근 소식</b>${D.log.slice(0,5).map(([t,m,b])=>`<div class="${b?'neg':''}"><span>${fmtT(t)}</span> ${m}</div>`).join('')}</div>`:''}
    <p class="sub">국경이 가깝거나 정복을 많이 하면 관계가 나빠지고, 교역·선물·공동의 적이 있으면 좋아집니다. 불가사의를 지으면 모두가 경계합니다.</p>${rows.join('')}`;
  w.querySelector('#dip-x').onclick=()=>dipToggle(false);
  w.querySelectorAll('[data-d]').forEach(e=>e.onclick=()=>{const k=e.dataset.d,o=+e.dataset.o;
    if(k==='war'){dipArm={o,t:performance.now()};dipRender(true);return}dipArm={o:-1,t:0};dipAct(k==='war!'?'war':k,o)});
}

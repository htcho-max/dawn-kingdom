'use strict';
// ---------- campaign stars, achievements, hero speech ----------
// Stars (both campaigns): ★ clear · ★★ the hero never fell (or, without a hero, no building lost) · ★★★ cleared within the par time.
const PAR={winter:720,feudal:840,hold:900,'c-david':420,'c-thermo':660,'c-pyramid':1500,'c-salsu':900,'c-eastwind':1200,'c-steppe':1500,'c-nagashino':900,'c-final':2400,'c-ansi':720,'c-gwiju':780,'c-jericho':900};
function missionStars(m){
  const hero=!!m.hero;
  const s2=hero?!G.heroLost0:!G.bldLost0,par=PAR[m.id]||m.limit||900,s3=G.t<=par;
  return{n:1+(s2?1:0)+(s3?1:0),s2,s3,hero,par};
}
function starsOf(id){const c=campLoad();return(c.stars||{})[id]||0}
const starTxt=n=>'★'.repeat(n)+'☆'.repeat(3-n);
function totalStars(){const s=campLoad().stars||{};return Object.values(s).reduce((a,b)=>a+b,0)}

// Achievements: saved per browser in dawn.ach
const ACH=[
  ['win1','첫 승리','자유 대전이나 문명 대전에서 처음 이기기'],
  ['conquest','정복자','문명의 시대에서 다른 문명을 모두 정복해 이기기'],
  ['wonder','불가사의의 주인','불가사의를 5분 동안 지켜 이기기'],
  ['relic','유물 수호자','유물 4개를 3분 동안 지켜 이기기'],
  ['modern','근대의 문','문명의 시대에서 근대에 들어서기'],
  ['bigmap','끝없는 땅의 왕','끝없는 땅(192×192)에서 이기기'],
  ['camp','이야기의 끝','클래식 캠페인 6개 모두 마치기'],
  ['ccamp','역사의 증인','역사 캠페인 1부 8개 모두 마치기'],
  ['ccamp2','역사의 증인 2','역사 캠페인 2부 3개 모두 마치기'],
  ['stars20','별 수집가','캠페인 별 20개 모으기'],
  ['stars3all','완벽주의자','모든 캠페인 임무에서 별 3개'],
  ['codex20','역사 탐험가','역사 도감 20칸 열기'],
  ['codexall','역사 박사','역사 도감 모두 열기'],
  ['sea','바다의 지배자','한 판에서 적의 배 5척 가라앉히기'],
  ['landing','상륙 작전','수송선으로 병사를 건너편 땅에 내려 주기'],
  ['hard','강적을 넘어','어려움 상대를 이기기'],
];
function achLoad(){try{return JSON.parse(localStorage.getItem('dawn.ach')||'{}')||{}}catch(e){return{}}}
function achGet(id){const a=achLoad();if(a[id])return;a[id]=Date.now();try{localStorage.setItem('dawn.ach',JSON.stringify(a))}catch(e){}
  const e=ACH.find(x=>x[0]===id);if(e){toast('🏅 업적 달성: '+e[1]);play('research')}}
function achAfterWin(){
  if(!G)return;const mis=scnDef();
  if(!mis){achGet('win1');if(MW>=192)achGet('bigmap');if(G.aiDiff.some((d,o)=>o&&d==='hard'))achGet('hard');
    if(RULES==='civ'){if(G.winBy==='wonder')achGet('wonder');else if(G.winBy==='relic')achGet('relic');else achGet('conquest')}}
  const c=campLoad(),cl=c.cleared||[];
  if(SCN.every(m=>cl.includes(m.id)))achGet('camp');
  if(CSCN.filter(m=>!m.part).every(m=>cl.includes(m.id)))achGet('ccamp');
  if(CSCN.filter(m=>m.part===2).every(m=>cl.includes(m.id)))achGet('ccamp2');
  if(totalStars()>=20)achGet('stars20');
  const st=c.stars||{};if(SCN.concat(CSCN).every(m=>st[m.id]===3))achGet('stars3all');
}
function achCodex(){const s=codexLoad(),n=codexEntries().filter(e=>s[e.key]).length;if(n>=20)achGet('codex20');if(n>=codexEntries().length)achGet('codexall')}
function achOpen(back){
  const a=achLoad(),n=ACH.filter(x=>a[x[0]]).length;overlay.hidden=false;
  overlay.innerHTML=`<div class="card ach"><h1>업적 <small>${n} / ${ACH.length}</small></h1><p class="sub">캠페인 별 ${totalStars()}개</p>
    <div class="achgrid">${ACH.map(([id,t,d])=>`<div class="achc${a[id]?' got':''}"><span class="medal" aria-hidden="true">${a[id]?'🏅':'🔒'}</span><div><b>${t}</b><small>${d}</small>${a[id]?`<small class="when">${new Date(a[id]).toLocaleDateString('ko-KR')}</small>`:''}</div></div>`).join('')}</div>
    <div class="row"><button class="ghost" id="ach-back">돌아가기</button></div></div>`;
  $('#ach-back').onclick=()=>{if(G&&started&&paused&&!G.over)togglePause(true);else showStart(back)};
}

// Hero speech: a short line in a bubble when a hero arrives or uses the skill
const HERO_LINES={
  hero_eulji:['고구려의 땅을 지키겠다!','물을 건너는 적을 쓸어버려라!'],
  hero_yi:['신에게는 아직 배가 남아 있습니다.','학익진을 펼쳐라!'],
  hero_genghis:['초원은 하나다!','바람처럼 달려라!'],
  hero_subutai:['길은 내가 찾는다.','적의 뒤로 돌아가라!'],
  hero_guanyu:['의리를 저버리지 않겠다!','청룡언월도를 받아라!'],
  hero_zhuge:['때를 기다릴 줄 알아야 하오.','동남풍이 분다!'],
  hero_musashi:['칼은 마음으로 쓴다.','두 칼을 함께!'],
  hero_nobunaga:['새 시대는 총으로 연다.','세 줄로 쏴라!'],
  hero_ramesses:['나일의 왕이 나가신다!','전차, 돌격하라!'],
  hero_cleo:['말 한마디가 군대보다 강하지요.','이리 오세요, 친구여.'],
  hero_leonidas:['스파르타는 물러서지 않는다!','방패를 맞대라!'],
  hero_alex:['세상 끝까지 가 보자!','망치가 모루를 친다!'],
  hero_david:['하나님의 이름으로 나아갑니다.','물맷돌 하나면 충분해!'],
  hero_joshua:['강하고 담대하라!','나팔을 불어라!'],
};
function heroSay(u,i){const L=HERO_LINES[u.type];if(!L||!L[i]||(u.owner!==0&&!visibleTo0(u)))return;u.say={t:G.t,txt:L[i]}}
function drawSpeech(u){
  if(!u.say||G.t-u.say.t>3.2)return;const p=isoW(u.x,u.y),h=(UTOP[u.type]||29)+18,a=Math.min(1,(3.2-(G.t-u.say.t))*2);
  ctx.save();ctx.globalAlpha=a;ctx.font='700 12px "Noto Sans KR",sans-serif';const w=ctx.measureText(u.say.txt).width+14,x=p.x-w/2,y=p.y-h-18;
  ctx.fillStyle='rgba(250,246,232,.95)';ctx.strokeStyle='rgba(60,45,25,.7)';ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(x,y,w,20,8);ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.moveTo(p.x-4,y+20);ctx.lineTo(p.x,y+26);ctx.lineTo(p.x+4,y+20);ctx.fill();
  ctx.fillStyle='#3a2a16';ctx.textAlign='center';ctx.fillText(u.say.txt,p.x,y+14);ctx.restore();
}

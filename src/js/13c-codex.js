'use strict';
// ---------- 역사 도감: civilizations, heroes, wonders, relics and enemy leaders met in play ----------
// An entry opens the first time it shows up in a game (dawn.codex in localStorage); locked ones stay as silhouettes.
const CODEX_TXT={
  civ:{
    korea:'한반도의 나라들. 고구려는 넓은 만주 벌판을 지켰고, 조선은 거북선과 화차 같은 발명으로 나라를 지켰습니다. 산성과 성벽이 튼튼했습니다.',
    mongol:'초원의 유목민. 말을 타고 활을 쏘는 기병으로 13세기에 아시아에서 유럽까지 이르는 가장 큰 땅의 제국을 세웠습니다.',
    china:'황허와 양쯔강에서 자란 오랜 문명. 종이·나침반·화약·인쇄술을 발명했고, 많은 사람과 만리장성으로 유명합니다.',
    japan:'바다로 둘러싸인 섬나라. 사무라이가 다스리던 전국 시대에 성을 많이 쌓았고, 조총을 일찍 받아들였습니다.',
    egypt:'나일강의 문명. 해마다 강이 넘쳐 땅이 기름졌고, 파라오는 피라미드와 거대한 신전을 지었습니다.',
    greece:'도시 국가들의 땅. 민주주의와 철학, 올림픽이 시작된 곳이며 큰 방패를 든 호플리테스가 밀집 대형으로 싸웠습니다.',
    israel:'성경 시대의 이스라엘. 열두 지파가 모여 나라를 이루었고, 다윗과 솔로몬 때 예루살렘을 중심으로 번영했습니다.',
  },
  wonder:{
    cheomseongdae:'신라 선덕여왕 때(7세기) 경주에 세운 천문대. 별과 하늘을 살펴 농사와 나라의 일을 정했다고 전해집니다. 동양에서 가장 오래된 천문대 가운데 하나입니다.',
    great_wall:'북쪽의 침입을 막으려고 여러 왕조가 이어 쌓은 성벽. 지금 남아 있는 대부분은 명나라 때 쌓은 것이고, 이어진 길이가 수천 킬로미터에 이릅니다.',
    himeji:'일본 효고현의 성. 하얀 벽이 날개를 편 백로 같다고 해서 백로성이라고도 부릅니다. 지금의 모습은 17세기 초에 완성되었습니다.',
    karakorum_1:'몽골 제국의 수도. 칭기즈칸의 아들 오고타이 칸이 세웠고, 여러 나라의 상인과 사절이 모이던 초원의 도시였습니다.',
    pyramid:'고대 이집트 파라오의 무덤. 기자의 대피라미드는 4500년쯤 전에 지어졌고, 오랫동안 세상에서 가장 높은 건축물이었습니다.',
    parthenon:'아테네 아크로폴리스 위의 신전. 기원전 5세기에 아테나 여신을 위해 지었고, 기둥과 균형 잡힌 모양이 서양 건축의 본보기가 되었습니다.',
    solomon_temple:'솔로몬 왕이 예루살렘에 지은 성전. 성경에는 백향목과 금으로 꾸몄다고 적혀 있고, 이스라엘 사람들이 하나님께 예배하던 중심이었습니다.',
  },
  relic:{
    statue:'사자는 여러 문명에서 왕과 힘을 나타냈습니다. 궁전과 신전 문 앞에는 사자 조각을 세워 지키게 했습니다.',
    bell:'동아시아의 절과 궁궐에서는 큰 청동 종을 쳐서 시간을 알리고 마음을 가다듬었습니다. 신라의 성덕대왕신종이 유명합니다.',
    seal:'옥새는 임금의 도장입니다. 나라의 중요한 문서에 찍어 임금의 뜻임을 보였고, 옥새를 가진 사람이 나라의 주인으로 여겨졌습니다.',
    scroll:'종이가 책이 되기 전에는 긴 두루마리에 글을 썼습니다. 경전과 역사, 법을 적은 두루마리는 귀하게 보관했습니다.',
    crown:'왕관은 왕의 자리를 나타냅니다. 신라의 금관처럼 금과 보석으로 꾸민 왕관은 그 나라의 솜씨와 부를 보여 줍니다.',
  },
  foe:{
    goliath:'블레셋의 거인 장수. 성경에 따르면 키가 매우 컸고 갑옷과 큰 창을 들었지만, 소년 다윗이 던진 물맷돌에 쓰러졌습니다.',
    xerxes:'페르시아 제국의 왕. 기원전 480년 큰 군대를 이끌고 그리스를 쳐들어왔고, 테르모필레에서 스파르타의 300 용사와 맞섰습니다.',
    muwatalli:'히타이트의 왕 무와탈리 2세. 기원전 1274년쯤 카데시에서 이집트의 람세스 2세와 큰 전차 전투를 벌였습니다.',
    sui_yang:'수나라의 황제 양제. 612년 백만이 넘는 군대로 고구려를 쳤지만, 을지문덕의 살수대첩에 크게 졌습니다.',
    cao_cao:'삼국 시대 위나라의 기틀을 세운 조조. 208년 적벽에서 유비와 손권의 연합군에게 불화살 공격을 받아 물러났습니다.',
    takeda:'다케다 가쓰요리. 이름난 기마대를 이끌었으나 1575년 나가시노에서 오다 노부나가의 조총 부대에 졌습니다.',
  },
};
const CODEX_CAT=[['civ','문명'],['hero','영웅'],['wonder','불가사의'],['relic','유물'],['foe','적장']];
function codexLoad(){try{return JSON.parse(localStorage.getItem('dawn.codex')||'{}')||{}}catch(e){return{}}}
function codexSeen(key){const c=codexLoad();if(c[key])return;c[key]=Date.now();try{localStorage.setItem('dawn.codex',JSON.stringify(c))}catch(e){}
  if(G&&started&&!G.over){const e=codexEntries().find(x=>x.key===key);if(e)toast(`역사 도감에 「${e.name}」이(가) 열렸습니다`)}achCodex()}
function codexEntries(){
  const R=RULESETS.civ,out=[];
  for(const [k,c] of Object.entries(R.CIV))out.push({key:'civ:'+k,cat:'civ',name:c.name,img:`art/emblems/${c.emblem}.webp`,sub:c.tag,txt:CODEX_TXT.civ[k],extra:'보너스: '+c.bon.join(' · ')});
  for(const [t,d] of Object.entries(R.UD))if(d.hero)out.push({key:'hero:'+t,cat:'hero',name:d.name,img:`art/heroes/${d.img}.webp`,sub:R.CIV[d.civ]?R.CIV[d.civ].name:'',txt:d.bio,extra:`기술 「${d.skill.name}」 ${d.skill.txt}`});
  for(const [k,c] of Object.entries(R.CIV))out.push({key:'wonder:'+c.wonder,cat:'wonder',name:WONDER_NAME[c.wonder],img:`art/wonders/${c.wonder}.webp`,sub:c.name,txt:CODEX_TXT.wonder[c.wonder],extra:'완성하면: '+(WONDER_FX[k]||'')});
  for(const [k,n] of RELIC_KINDS)out.push({key:'relic:'+k,cat:'relic',name:n,img:`art/relics/${k}.webp`,sub:'유물',txt:CODEX_TXT.relic[k]});
  for(const m of CSCN)if(m.foe)out.push({key:'foe:'+m.foe,cat:'foe',name:m.foeName,img:`art/foes/${m.foe}.webp`,sub:'역사 캠페인 · '+m.name,txt:CODEX_TXT.foe[m.foe]});
  return out;
}
// what a running game shows the player: civilizations at the table, heroes on the field, wonders standing, relics found
function codexTick(){
  if(RULES!=='civ'||!G)return;
  G.codexT=(G.codexT||0)-1;if(G.codexT>0)return;G.codexT=4;
  const c=codexLoad(),see=k=>{if(!c[k])codexSeen(k)};
  for(const P of G.players)if(P.civ&&RULESETS.civ.CIV[P.civ])see('civ:'+P.civ);
  for(const u of G.units)if(!u.dead&&UD[u.type].hero&&visibleTo0(u))see('hero:'+u.type);
  for(const b of G.blds)if(!b.dead&&b.type==='wonder'&&b.built>=1&&knownTo0(b)){const w=(civOf(b.owner)||{}).wonder;if(w)see('wonder:'+w)}
  if(G.relics)for(const r of G.relics)if(G.exp[idx(Math.floor(r.x/T),Math.floor(r.y/T))])see('relic:'+r.k);
  const m=scnDef();if(m&&m.foe)see('foe:'+m.foe);
}
function codexOpen(cat){
  const es=codexEntries(),seen=codexLoad(),cur=cat||'civ',n=es.filter(e=>seen[e.key]).length;
  const list=es.filter(e=>e.cat===cur);
  overlay.hidden=false;
  overlay.innerHTML=`<div class="card codex"><div class="cxhead"><h1>역사 도감</h1><span class="sub">${n} / ${es.length} 열림 · 게임에서 만나면 열립니다</span></div>
    <div class="tabs cxtabs" role="tablist">${CODEX_CAT.map(([k,l])=>`<button role="tab" aria-selected="${k===cur}" data-cx="${k}">${l} <small>${es.filter(e=>e.cat===k&&seen[e.key]).length}/${es.filter(e=>e.cat===k).length}</small></button>`).join('')}</div>
    <div class="cxgrid">${list.map(e=>{const o=!!seen[e.key];return`<button class="cxe${o?'':' lock'}" data-key="${e.key}" ${o?'':'aria-label="아직 만나지 못함"'}><img src="${e.img}" alt=""><b>${o?e.name:'???'}</b><small>${o?e.sub:''}</small></button>`}).join('')}</div>
    <div class="cxdetail" id="cx-detail"><p class="note">그림을 누르면 이야기가 나옵니다.</p></div>
    <div class="row"><button class="ghost" id="cx-back">돌아가기</button></div></div>`;
  overlay.querySelectorAll('[data-cx]').forEach(b=>b.onclick=()=>codexOpen(b.dataset.cx));
  overlay.querySelectorAll('.cxe').forEach(b=>b.onclick=()=>{const e=es.find(x=>x.key===b.dataset.key),o=!!seen[e.key],d=$('#cx-detail');
    overlay.querySelectorAll('.cxe').forEach(x=>x.classList.toggle('on',x===b));
    d.innerHTML=o?`<img src="${e.img}" alt=""><div><h3>${e.name} <small>${e.sub}</small></h3><p>${e.txt||''}</p>${e.extra?`<p class="sub">${e.extra}</p>`:''}</div>`:`<p class="note">아직 만나지 못했습니다. 문명의 시대에서 ${{civ:'이 문명과 함께 게임을 하면',hero:'이 영웅을 만나면',wonder:'이 불가사의가 완성되는 것을 보면',relic:'유물 승리 판에서 이 유물을 찾으면',foe:'역사 캠페인에서 이 적장과 싸우면'}[e.cat]} 열립니다.</p>`});
  $('#cx-back').onclick=()=>{if(G&&started&&paused&&!G.over)togglePause(true);else showStart('civ')};
}

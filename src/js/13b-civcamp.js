'use strict';
// ---------- 문명의 시대: 역사 캠페인 ----------
// Missions run on the civ rules with diplomacy off; the same engine as the classic campaign
// (goals, setup, tick, check) plus a story screen with the scene picture before each one.
{
  const U=RULESETS.civ.UD;
  U.goliath={...U.manatarms,boss:true,name:'골리앗',hp:900,atk:20,arm:[5,1],speed:44,rate:2,los:7,bonus:{},cost:{food:999},age:9,
    desc:'블레셋의 거인 장수. 가까이서는 당할 수 없을 만큼 강하지만, 날아오는 돌을 막는 갑옷은 약합니다.'};
}
// a band of sea across the line between two starts, with one narrow pass in the middle
function scnWall(a,b,gap,w){
  const mx=(a.x+b.x)/2,my=(a.y+b.y)/2,l=Math.hypot(b.x-a.x,b.y-a.y)||1,dx=(b.x-a.x)/l,dy=(b.y-a.y)/l;
  const mask=new Uint8Array(N),pass=new Uint8Array(N);
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const rx=x+.5-mx,ry=y+.5-my,al=rx*dx+ry*dy,pr=-rx*dy+ry*dx;
    if(Math.abs(al)<=w&&Math.abs(pr)>gap/2)mask[idx(x,y)]=1;else if(Math.abs(al)<=w+3&&Math.abs(pr)<=gap/2+1)pass[idx(x,y)]=1}
  for(const r of G.res){if(r.dead)continue;const i=idx(r.tx,r.ty);if(mask[i]||pass[i]){r.dead=true;occupy(r,false)}}
  G.res=G.res.filter(r=>!r.dead);
  for(let i=0;i<N;i++)if(mask[i]){G.water[i]=1;G.block[i]=WATER;G.place[i]=WATER}
  bakeTerrain(G.seed);
  return{x:mx,y:my,dx,dy};
}
const scnHero=(o,t)=>G.units.find(u=>u.owner===o&&u.type===t&&!u.dead);
function scnRevive(S,t,secs){ // a mission hero comes back on his own after a short wait
  const h=scnHero(0,t);if(h){S.down=0;return}
  if(!S.down){S.down=G.t;return}
  if(G.t-S.down<secs)return;const tc=tcOf(0);if(!tc)return;
  const P=G.players[0];if(P.heroT)delete P.heroT[t];S.down=0;scnSpawnNear(t,0,tc,1);toast(UD[t].name+'이 다시 싸우러 나왔습니다')
}
function scnWave(o,list,tgt){const etc=tcOf(o);if(!etc||!tgt)return[];let us=[];for(const [t,n] of list)if(n>0)us=us.concat(scnSpawnNear(t,o,etc,n));if(us.length)scnMarch(us,tgt);return us}

const CSCN=[
  {id:'c-david',set:'civ',name:'다윗과 골리앗',civ:'israel',scene:'david_goliath',hero:'david',learn:'영웅과 기술 버튼',
    story:['엘라 골짜기 건너편에 블레셋 군대가 진을 쳤습니다.','거인 장수 골리앗이 날마다 나와 싸울 사람을 부르지만, 아무도 나서지 못합니다.','어린 목동 다윗이 물맷돌 다섯 개를 들고 앞으로 나섭니다.'],
    brief:'골리앗은 가까이서 싸우면 너무 강합니다. 병영에서 투석병을 모아 멀리서 돌을 던지고, 다윗을 선택해 물맷돌(F 또는 기술 버튼)로 큰 피해를 주세요. 다윗이 쓰러져도 30초 뒤 다시 나옵니다.',
    opt:{size:64,np:2,mtype:'grass',layout:'ring',diffs:['easy','easy']},passive:[1],noHero:[1],armyCap:{1:6},names:{1:'블레셋'},
    goals:[
      {t:'투석병 8명 모으기',done:()=>cU(0,'slinger')>=8},
      {t:'다윗의 물맷돌 쓰기',done:S=>!!S.slung},
      {t:'골리앗 쓰러뜨리기',done:S=>!!S.gdead},
    ],
    setup(S){const P=G.players[0];P.age=1;P.tech.add('feudal');P.food+=250;P.wood+=250;P.gold+=100;
      const s=startOf(0),tc=tcOf(0);scnBuildNear('barracks',0,s.x-5,s.y+4);scnBuildNear('house',0,s.x+4,s.y-5);scnBuildNear('house',0,s.x+6,s.y-6);scnBuildNear('house',0,s.x+8,s.y-5);
      scnSpawnNear('villager',0,tc,3);scnSpawnNear('slinger',0,tc,3);scnSpawnNear('hero_david',0,tc,1);
      const e=startOf(1),P1=G.players[1];P1.age=1;P1.tech.add('feudal');
      const gx=e.x+(s.x-e.x)*0.42,gy=e.y+(s.y-e.y)*0.42,g=spawnUnit('goliath',1,gx*T,gy*T);S.g=g.id;
      for(let i=0;i<4;i++)spawnUnit(i<2?'spearman':'militia',1,(gx+(i%2?1.2:-1.2))*T,(gy+(i<2?1:-1))*T);
      S.adv=150;S.slung=0;S.gdead=0;G.pings.push({x:gx*T,y:gy*T,t:6});
      for(let y=-6;y<=6;y++)for(let x=-6;x<=6;x++){const tx=Math.floor(gx)+x,ty=Math.floor(gy)+y;if(inb(tx,ty)&&x*x+y*y<=36)G.exp[idx(tx,ty)]=1}},
    tick(S){
      const d=scnHero(0,'hero_david');if(d&&(d.skT||0)-G.t>10)S.slung=1;
      scnRevive(S,'hero_david',30);
      if(!S.said&&G.t>12){S.said=1;toast('골리앗: "나와 싸울 자를 보내라!"',true)}
      const g=G.units.find(u=>u.id===S.g&&!u.dead),me=tcOf(0);if(!g||!me)return;
      if(G.t>=S.adv){S.adv=G.t+150;const near=G.units.filter(u=>u.owner===1&&!u.dead&&u!==g&&u.type!=='villager'&&Math.hypot(u.x-g.x,u.y-g.y)<10*T);
        scnMarch([g,...near],me);scnWave(1,[['spearman',2],['militia',1]],me);toast('골리앗이 군대와 함께 진격해 옵니다!',true);play('alert')}
      else if(g.state==='idle'&&G.t>150)scnMarch([g],me)},
    onKill(S,o){if(o.kind==='unit'&&o.type==='goliath'){S.gdead=1;toast('골리앗이 쓰러졌습니다! 블레셋 군대가 달아납니다');for(const u of G.units)if(u.owner===1&&!u.dead&&u.type!=='villager'){const c=center(tcOf(1)||u);cmdMove(u,c.x,c.y)}}},
    check(S){return S.gdead?'win':null}},

  {id:'c-thermo',set:'civ',name:'테르모필레',civ:'greece',scene:'thermopylae',hero:'leonidas',learn:'지형과 방어 기술',
    story:['페르시아의 대군이 바다와 절벽 사이의 좁은 길로 몰려옵니다.','레오니다스 왕과 그리스의 호플리테스가 그 길목을 막아섰습니다.','넓은 들에서는 이길 수 없지만, 좁은 골짜기라면 버틸 수 있습니다.'],
    brief:'바다 사이로 난 좁은 길목(깜빡이는 곳)에 호플리테스를 세워 10분 동안 마을을 지키세요. 레오니다스를 선택하고 테르모필레(F)를 쓰면 주변 아군이 받는 피해가 절반이 됩니다. 병영에서 호플리테스를 더 훈련할 수 있습니다.',
    opt:{size:64,np:2,mtype:'grass',layout:'ring',diffs:['normal','normal']},passive:[1],noHero:[1],armyCap:{1:0},names:{1:'페르시아'},limit:600,
    goals:[{t:'10분 동안 마을회관 지키기',done:()=>G.t>=600}],
    setup(S){const P=G.players[0];P.age=1;P.tech.add('feudal');P.food=700;P.wood=500;P.gold=350;
      const gap=scnWall(G.starts[0],G.starts[1],5,2.2);S.gx=gap.x;S.gy=gap.y;
      const s=startOf(0),tc=tcOf(0);scnBuildNear('barracks',0,s.x-5,s.y+4);for(let i=0;i<6;i++)scnBuildNear('house',0,s.x+1+i*2,s.y-6-(i%2)*2);
      scnSpawnNear('villager',0,tc,4);
      const army=scnSpawnNear('hoplite',0,tc,10).concat(scnSpawnNear('archer',0,tc,4),scnSpawnNear('hero_leonidas',0,tc,1));
      const hx=(gap.x-gap.dx*3.5)*T,hy=(gap.y-gap.dy*3.5)*T;army.forEach((u,i)=>cmdMove(u,hx+((i%5)-2)*20,hy+(Math.floor(i/5)-1)*20));
      const P1=G.players[1];P1.age=2;S.next=75;S.k=0;G.pings.push({x:gap.x*T,y:gap.y*T,t:8})},
    tick(S){scnRevive(S,'hero_leonidas',40);if(G.t<S.next)return;S.next+=80;S.k++;const k=S.k,me=tcOf(0);if(!me)return;
      scnWave(1,[['spearman',2+k],['archer',1+Math.floor(k/2)],['knight',Math.min(3,k-2)],['manatarms',Math.min(3,k-4)]],me);
      toast(k===1?'페르시아의 첫 부대가 길목으로 다가옵니다':`페르시아 ${k}진이 다가옵니다`,true);play('alert')},
    check(S){return G.t>=600?'win':null}},

  {id:'c-pyramid',set:'civ',name:'피라미드의 시대',civ:'egypt',scene:'pyramid_age',hero:'ramesses_ii',learn:'불가사의 승리',
    story:['나일강의 풍요로 이집트는 큰 나라가 되었습니다.','파라오는 영원히 남을 피라미드를 짓기로 했습니다.','하지만 북쪽의 히타이트가 전차를 몰고 공사를 막으러 옵니다.'],
    brief:'일꾼 여럿을 붙여 피라미드(건물 목록 세 번째 쪽의 불가사의)를 짓고, 완성한 뒤 5분 동안 지키세요. 히타이트 전차는 창병으로 막고, 마을회관에서 람세스 2세를 부를 수 있습니다.',
    opt:{size:64,np:2,mtype:'desert',layout:'ring',diffs:['normal','normal'],wonderWin:true},passive:[1],noHero:[1],armyCap:{1:0},names:{1:'히타이트'},bldAge:{wonder:1},
    goals:[
      {t:'피라미드 짓기 시작',done:()=>G.blds.some(b=>b.owner===0&&b.type==='wonder'&&!b.dead)},
      {t:'피라미드 완성',done:S=>!!S.built},
      {t:'완성 후 5분 지키기 (화면 위 남은 시간)',show:S=>!!S.built,done:()=>false},
    ],
    setup(S){const P=G.players[0];P.age=1;P.tech.add('feudal');P.food=1400;P.wood=1400;P.gold=1000;
      const s=startOf(0),tc=tcOf(0);for(let i=0;i<4;i++)scnBuildNear('house',0,s.x-6+i*2,s.y-6);scnBuildNear('barracks',0,s.x-6,s.y+3);
      scnSpawnNear('villager',0,tc,9);scnSpawnNear('spearman',0,tc,5);scnSpawnNear('archer',0,tc,4);scnSpawnNear('chariot',0,tc,2);
      const P1=G.players[1];P1.age=2;S.next=150;S.k=0},
    tick(S){const w=G.blds.find(b=>b.owner===0&&b.type==='wonder'&&!b.dead);if(w&&w.built>=1)S.built=1;
      if(G.t<S.next)return;S.next+=95;S.k++;const k=S.k,tgt=w||tcOf(0);if(!tgt)return;
      scnWave(1,[['chariot',1+k],['spearman',1+k],['archer',Math.floor(k/2)+1],['ram',k>=3?1:0]],tgt);
      toast(k===1?'히타이트 전차가 공사장을 노리고 달려옵니다!':`히타이트 ${k}진이 다가옵니다`,true);play('alert')},
    check(S){if(S.built&&!G.blds.some(b=>b.owner===0&&b.type==='wonder'&&!b.dead))return'피라미드가 무너졌습니다.';return null}},
];
const bldAge=t=>{const m=scnDef();return m&&m.bldAge&&m.bldAge[t]!==undefined?m.bldAge[t]:BD[t].age};

// ---- story screen and mission list (문명의 시대 tab) ----
function civMissionStory(i){
  const m=CSCN[i],C=RULESETS.civ.CIV[m.civ];started=false;overlay.hidden=false;
  overlay.innerHTML=`<div class="card story"><img class="scene" src="art/scenes/${m.scene}.webp" alt="">
    <div class="storyrow">${m.hero?`<img class="portrait" src="art/heroes/${m.hero}.webp" alt="">`:''}<div><p class="sub">역사 캠페인 ${i+1} · ${C.name}</p><h1>${m.name}</h1>${m.story.map(s=>`<p>${s}</p>`).join('')}</div></div>
    <p class="note">${m.brief}</p><div class="row"><button class="go" id="st-go">시작</button><button class="ghost" id="st-back">돌아가기</button></div></div>`;
  $('#st-go').onclick=()=>{audioInit();startMission(i,null,CSCN)};$('#st-back').onclick=()=>showStart('civ');
}
function civCampHTML(){
  const cl=campCleared();
  return`<h2>역사 캠페인</h2><div class="ccamp">${CSCN.map((m,i)=>{const open=campOpen(i,CSCN),done=cl.includes(m.id),C=RULESETS.civ.CIV[m.civ];
    return`<div class="cmis${done?' done':''}${open?'':' locked'}"><img src="art/scenes/${m.scene}.webp" alt=""><div class="cm"><b>${i+1}. ${m.name}</b>
      <small>${C.name} · ${m.learn}${done?' · 완료':''}</small>${open?`<button class="go sm" data-cmis="${i}">${done?'다시 하기':'이야기 보기'}</button>`:'<small>앞 임무를 마치면 열립니다</small>'}</div></div>`}).join('')}</div>
  <p class="note">나머지 다섯 임무(살수대첩, 동남풍, 초원의 통일, 나가시노, 마지막 시험)는 다음에 이어집니다.</p>`;
}
function wireCivCamp(root){root.querySelectorAll('[data-cmis]').forEach(b=>b.onclick=()=>{audioInit();civMissionStory(+b.dataset.cmis)})}

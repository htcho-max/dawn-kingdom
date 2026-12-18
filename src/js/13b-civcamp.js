'use strict';
// ---------- 문명의 시대: 역사 캠페인 ----------
// Missions run on the civ rules with diplomacy off; the same engine as the classic campaign
// (goals, setup, tick, check) plus a story screen with the scene picture before each one.
{
  const U=RULESETS.civ.UD;
  U.goliath={...U.manatarms,boss:true,portrait:'foes/goliath',name:'골리앗',hp:900,atk:20,arm:[5,1],speed:44,rate:2,los:7,bonus:{},cost:{food:999},age:9,
    desc:'블레셋의 거인 장수. 가까이서는 당할 수 없을 만큼 강하지만, 날아오는 돌을 막는 갑옷은 약합니다.'};
}
// a band of water across the line between two starts, open only at the given crossings (offsets along the band)
function scnWall(a,b,gap,w,offs=[0]){
  const mx=(a.x+b.x)/2,my=(a.y+b.y)/2,l=Math.hypot(b.x-a.x,b.y-a.y)||1,dx=(b.x-a.x)/l,dy=(b.y-a.y)/l;
  const mask=new Uint8Array(N),pass=new Uint8Array(N);
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const rx=x+.5-mx,ry=y+.5-my,al=rx*dx+ry*dy,pr=-rx*dy+ry*dx,op=offs.some(o=>Math.abs(pr-o)<=gap/2);
    if(Math.abs(al)<=w&&!op)mask[idx(x,y)]=1;else if(Math.abs(al)<=w+1&&op&&G.water[idx(x,y)]){const i=idx(x,y);G.water[i]=0;G.block[i]=null;G.place[i]=null} // keep the fords dry even over a pond
    else if(Math.abs(al)<=w+3&&offs.some(o=>Math.abs(pr-o)<=gap/2+1))pass[idx(x,y)]=1}
  for(const r of G.res){if(r.dead)continue;const i=idx(r.tx,r.ty);if(mask[i]||pass[i]){r.dead=true;occupy(r,false)}}
  G.res=G.res.filter(r=>!r.dead);
  for(let i=0;i<N;i++)if(mask[i]){G.water[i]=1;G.block[i]=WATER;G.place[i]=WATER}
  bakeTerrain(G.seed);
  return{x:mx,y:my,dx,dy,fords:offs.map(o=>({x:mx-dy*o,y:my+dx*o}))};
}
// a palisade of walls across the approach, d tiles from a toward b, with openings at the given offsets
function scnPalisade(o,a,b,d,half,gaps){
  const l=Math.hypot(b.x-a.x,b.y-a.y)||1,dx=(b.x-a.x)/l,dy=(b.y-a.y)/l,cx=a.x+dx*d,cy=a.y+dy*d;let n=0,dry=0;
  for(let y=Math.floor(cy-half-2);y<=cy+half+2;y++)for(let x=Math.floor(cx-half-2);x<=cx+half+2;x++){
    const rx=x+.5-cx,ry=y+.5-cy,al=rx*dx+ry*dy,pr=-rx*dy+ry*dx;
    if(Math.abs(al)<=3&&gaps.some(g=>Math.abs(pr-g)<1.6)&&inb(x,y)&&G.water[idx(x,y)]){const i=idx(x,y);G.water[i]=0;G.block[i]=null;G.place[i]=null;dry=1} // openings stay dry
    if(Math.abs(al)<=4&&gaps.some(g=>Math.abs(pr-g)<1.6))for(const r of G.res)if(!r.dead&&r.tx===x&&r.ty===y&&r.sub==='tree'){r.dead=true;occupy(r,false)}
    if(Math.abs(al)>0.8||Math.abs(pr)>half||gaps.some(g=>Math.abs(pr-g)<1.3))continue;
    for(const r of G.res)if(!r.dead&&r.tx===x&&r.ty===y){r.dead=true;occupy(r,false)}
    if(canPlace('wall',x,y,-1,false)){placeBld('wall',o,x,y,true);n++}}
  G.res=G.res.filter(r=>!r.dead);if(dry){G.wbody=null;bakeTerrain(G.seed)}return n;
}
const scnWaveDone=(S,i)=>!!S.w[i]&&S.w[i].every(id=>!G.units.some(u=>u.id===id&&!u.dead));
const scnHero=(o,t)=>G.units.find(u=>u.owner===o&&u.type===t&&!u.dead);
function scnRevive(S,t,secs){ // a mission hero comes back on his own after a short wait
  const h=scnHero(0,t);if(h){S.down=0;return}
  if(!S.down){S.down=G.t;return}
  if(G.t-S.down<secs)return;const tc=tcOf(0);if(!tc)return;
  const P=G.players[0];if(P.heroT)delete P.heroT[t];S.down=0;scnSpawnNear(t,0,tc,1);toast(UD[t].name+'이 다시 싸우러 나왔습니다')
}
function scnWave(o,list,tgt){const etc=tcOf(o);if(!etc||!tgt)return[];let us=[];for(const [t,n] of list)if(n>0)us=us.concat(scnSpawnNear(t,o,etc,n));if(us.length)scnMarch(us,tgt);return us}

const CSCN=[
  {id:'c-david',set:'civ',foe:'goliath',foeName:'골리앗',name:'다윗과 골리앗',civ:'israel',scene:'david_goliath',hero:'david',learn:'영웅과 기술 버튼',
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

  {id:'c-thermo',set:'civ',foe:'xerxes',foeName:'크세르크세스',name:'테르모필레',civ:'greece',scene:'thermopylae',hero:'leonidas',learn:'지형과 방어 기술',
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

  {id:'c-pyramid',set:'civ',foe:'muwatalli',foeName:'무와탈리 2세',name:'피라미드의 시대',civ:'egypt',scene:'pyramid_age',hero:'ramesses_ii',learn:'불가사의 승리',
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
  {id:'c-salsu',set:'civ',foe:'sui_yang',foeName:'수 양제',name:'살수대첩',civ:'korea',scene:'salsu',hero:'eulji_mundeok',learn:'유인과 지형',
    story:['수나라 황제가 수십만 대군을 보내 고구려로 쳐들어왔습니다.','을지문덕 장군은 싸우는 척 물러나며 적을 살수 강가로 끌어들입니다.','적이 강을 건널 때, 막아 두었던 강물이 한꺼번에 쏟아집니다.'],
    brief:'강을 건너는 얕은 여울은 두 곳(깜빡이는 곳)뿐입니다. 수나라 부대가 여울을 건널 때 을지문덕을 선택해 살수대첩(F)을 쓰면 강물이 적을 휩쓸어 큰 피해를 줍니다. 수나라 부대 세 번을 모두 물리치세요.',
    opt:{size:64,np:2,mtype:'grass',layout:'ring',diffs:['normal','normal']},passive:[1],noHero:[1],armyCap:{1:0},names:{1:'수나라'},
    goals:[
      {t:'여울에서 강물로 적 5명 휩쓸기',done:S=>(S.swept||0)>=5},
      {t:'수나라 1진 물리치기',show:S=>S.w.length>=1,done:S=>scnWaveDone(S,0)},
      {t:'수나라 2진 물리치기',show:S=>S.w.length>=2,done:S=>scnWaveDone(S,1)},
      {t:'수나라 3진 물리치기',show:S=>S.w.length>=3,done:S=>scnWaveDone(S,2)},
    ],
    setup(S){const P=G.players[0];P.age=1;P.tech.add('feudal');P.food=600;P.wood=600;P.gold=300;
      const r=scnWall(G.starts[0],G.starts[1],4,2.2,[-11,11]);S.fords=r.fords;
      const s=startOf(0),tc=tcOf(0);scnBuildNear('barracks',0,s.x-5,s.y+4);for(let i=0;i<4;i++)scnBuildNear('house',0,s.x+1+i*2,s.y-6);
      scnSpawnNear('villager',0,tc,4);scnSpawnNear('archer',0,tc,10);scnSpawnNear('spearman',0,tc,6);scnSpawnNear('hero_eulji',0,tc,1);
      G.players[1].age=2;S.w=[];S.next=90;S.swept=0;S.sk=0;for(const f of r.fords)G.pings.push({x:f.x*T,y:f.y*T,t:8})},
    tick(S){scnRevive(S,'hero_eulji',40);const h=scnHero(0,'hero_eulji');
      if(h&&(h.skT||0)>S.sk+1){S.sk=h.skT;let n=0; // the dammed river is released over the fords
        for(const e of G.units){if(e.dead||e.gar||e.owner!==1||Math.hypot(e.x-h.x,e.y-h.y)>8*T)continue;
          if(!S.fords.some(f=>Math.hypot(e.x/T-f.x,e.y/T-f.y)<4.5))continue;damage(e,70,h);(e.eff||(e.eff={})).slowT=G.t+8;n++}
        if(n){S.swept+=n;toast(`강물이 수나라 군사 ${n}명을 휩쓸었습니다!`);for(const f of S.fords)G.fx.push({x:f.x*T,y:f.y*T,ring:true,t:1.4,l:1.4,r:4.5*T,c:'#7ec8ff'})}}
      if(S.w.length<3&&G.t>=S.next){const k=S.w.length+1,me=tcOf(0);S.next=G.t+180;
        S.w.push(scnWave(1,[['militia',4+2*k],['spearman',2+k],['archer',1+k],['knight',k]],me).map(u=>u.id));
        toast(`수나라 ${k}진이 강을 건너려고 다가옵니다!`,true);play('alert')}},
    check(S){return S.w.length===3&&scnWaveDone(S,2)&&scnWaveDone(S,1)&&scnWaveDone(S,0)?'win':null}},

  {id:'c-eastwind',set:'civ',foe:'cao_cao',foeName:'조조',name:'동남풍',civ:'china',scene:'east_wind',hero:'zhuge_liang',learn:'두 영웅 함께 쓰기',
    story:['조조의 대군이 강 건너편에 진을 쳤습니다.','제갈량은 하늘을 살피고, 곧 동남쪽에서 바람이 불어온다고 말합니다.','바람이 불면 불길이 적 진영을 덮치고, 관우가 그 틈으로 돌격합니다.'],
    brief:'제갈량을 적 진영 가까이 데려가 동남풍(F)을 쓰면 불길이 적 군사와 건물을 태웁니다. 관우의 청룡언월도(F)로 적진을 돌파하고, 강을 건너는 길목은 하나뿐입니다. 조조군 마을회관을 무너뜨리면 이깁니다.',
    opt:{size:64,np:2,mtype:'grass',layout:'ring',diffs:['normal','normal']},passive:[1],noHero:[1],armyCap:{1:6},names:{1:'조조군'},
    goals:[
      {t:'동남풍으로 적 건물 3채 태우기',done:S=>(S.burnt||0)>=3},
      {t:'조조군 감시탑 모두 부수기',done:()=>cB(1,'tower')===0},
      {t:'조조군 마을회관 무너뜨리기',done:()=>!tcOf(1)},
    ],
    setup(S){const P=G.players[0];P.age=2;P.tech.add('feudal');P.tech.add('castle');P.food=800;P.wood=700;P.gold=600;
      const r=scnWall(G.starts[0],G.starts[1],5,2.2,[0]);S.ford={x:r.x,y:r.y};
      const s=startOf(0),tc=tcOf(0);scnBuildNear('barracks',0,s.x-5,s.y+4);for(let i=0;i<6;i++)scnBuildNear('house',0,s.x+1+i*2,s.y-6-(i%2)*2);
      scnSpawnNear('villager',0,tc,4);scnSpawnNear('chukonu',0,tc,8);scnSpawnNear('pikeman',0,tc,6);scnSpawnNear('knight',0,tc,3);
      scnSpawnNear('hero_zhuge',0,tc,1);scnSpawnNear('hero_guanyu',0,tc,1);
      const e=startOf(1),P1=G.players[1];P1.age=2;const etc=tcOf(1),tx=(r.x-e.x),ty=(r.y-e.y),tl=Math.hypot(tx,ty)||1;
      for(const [a,b] of [[7,-4],[7,4],[4,0]])scnBuildNear('tower',1,e.x+tx/tl*a-ty/tl*b,e.y+ty/tl*a+tx/tl*b);
      scnBuildNear('barracks',1,e.x-5,e.y+4);scnBuildNear('stable',1,e.x+4,e.y-6);for(let i=0;i<3;i++)scnBuildNear('house',1,e.x-6+i*2,e.y-6);
      scnSpawnNear('manatarms',1,etc,6);scnSpawnNear('crossbow',1,etc,5);scnSpawnNear('knight',1,etc,3);
      S.next=200;S.k=0;S.sk=0;S.burnt=0;G.pings.push({x:r.x*T,y:r.y*T,t:8})},
    tick(S){scnRevive(S,'hero_zhuge',45);const z=scnHero(0,'hero_zhuge');
      if(z&&(z.skT||0)>S.sk+1){S.sk=z.skT;S.burnt+=G.blds.filter(b=>!b.dead&&b.owner===1&&rectDist(z.x,z.y,b)<=9*T).length}
      if(G.t<S.next)return;S.next+=160;S.k++;const k=S.k;scnWave(1,[['manatarms',2+k],['crossbow',2],['knight',k>=2?2:0]],tcOf(0));toast('조조군이 강을 건너 반격해 옵니다',true);play('alert')},
    check(S){return null}},

  {id:'c-steppe',set:'civ',name:'초원의 통일',civ:'mongol',scene:'steppe',hero:'genghis_khan',learn:'기동과 습격',
    story:['넓은 초원에는 수많은 부족이 서로 다투며 살았습니다.','테무친은 흩어진 부족을 하나로 모으기로 결심합니다.','게르를 접어 말에 싣고, 초원 끝까지 달려갑니다.'],
    brief:'초원의 네 부족(타타르·메르키트·케레이트·나이만)을 차례로 무너뜨리세요. 마을회관을 선택해 "게르 접기"를 누르면 수레가 되어 따라올 수 있고, 가까운 곳에서 다시 펼치면 그곳에서 일꾼과 군대를 만들 수 있습니다.',
    opt:{size:96,np:5,mtype:'grass',layout:'ring',diffs:['easy','easy','easy','easy','easy']},passive:[1,2,3,4],noHero:[1,2,3,4],armyCap:{1:3,2:3,3:4,4:5},
    names:{1:'타타르',2:'메르키트',3:'케레이트',4:'나이만'},
    goals:[
      {t:'게르 접어서 옮기기',done:S=>!!S.folded},
      {t:'타타르 무너뜨리기',done:()=>G.players[1].out},
      {t:'메르키트 무너뜨리기',done:()=>G.players[2].out},
      {t:'케레이트 무너뜨리기',done:()=>G.players[3].out},
      {t:'나이만 무너뜨리기',done:()=>G.players[4].out},
    ],
    setup(S){const P=G.players[0];P.age=1;P.tech.add('feudal');P.food=600;P.wood=500;P.gold=400;
      const s=startOf(0),tc=tcOf(0);for(let i=0;i<4;i++)scnBuildNear('house',0,s.x+1+i*2,s.y-6);scnBuildNear('stable',0,s.x-6,s.y+3);
      scnSpawnNear('villager',0,tc,4);scnSpawnNear('mangudai',0,tc,8);scnSpawnNear('keshik',0,tc,4);scnSpawnNear('hero_genghis',0,tc,1);
      for(const o of [1,2,3,4]){const Q=G.players[o];Q.age=1;const etc=tcOf(o),e=startOf(o);scnSpawnNear('spearman',o,etc,1+o);scnSpawnNear('archer',o,etc,1+Math.floor(o/2));if(o>=3)scnBuildNear('tower',o,e.x+3,e.y+3)}},
    tick(S){scnRevive(S,'hero_genghis',40);if(!S.folded&&G.units.some(u=>u.owner===0&&u.type==='gercart'&&!u.dead))S.folded=1},
    check(S){return null}},

  {id:'c-nagashino',set:'civ',foe:'takeda',foeName:'다케다 가쓰요리',name:'나가시노',civ:'japan',scene:'nagashino',hero:'oda_nobunaga',learn:'화약 시대 상성',
    story:['다케다 가문의 기마 무사들은 천하에서 가장 강하다고 불렸습니다.','오다 노부나가는 나무 울타리를 세우고 그 뒤에 조총대를 늘어세웠습니다.','말발굽 소리가 가까워집니다. 지금은 화약의 시대입니다.'],
    brief:'울타리 뒤에서 아시가루 조총대로 쏘고, 울타리 틈은 창병으로 막으세요. 노부나가를 선택해 3단 사격(F)을 쓰면 주변 총병이 빨리 쏩니다. 다케다 기병의 돌격 여섯 번을 모두 막으면 이깁니다.',
    opt:{size:64,np:2,mtype:'grass',layout:'ring',diffs:['normal','normal']},passive:[1],noHero:[1],armyCap:{1:0},names:{1:'다케다군'},
    goals:[{t:'기병 돌격 6번 막기',done:S=>S.w.length===6&&S.w.every((_,i)=>scnWaveDone(S,i))}],
    setup(S){const P=G.players[0];P.age=2;P.tech.add('feudal');P.tech.add('castle');P.food=600;P.wood=600;P.gold=500;
      const s=startOf(0),tc=tcOf(0);for(let i=0;i<6;i++)scnBuildNear('house',0,s.x-8+i*2,s.y-6-(i%2)*2);scnBuildNear('barracks',0,s.x-6,s.y+3);
      S.walls=scnPalisade(0,G.starts[0],G.starts[1],9,13.5,[-5,5]);
      const l=Math.hypot(G.starts[1].x-s.x,G.starts[1].y-s.y),dx=(G.starts[1].x-s.x)/l,dy=(G.starts[1].y-s.y)/l;
      const ash=scnSpawnNear('ashigaru',0,tc,12),pk=scnSpawnNear('pikeman',0,tc,6);scnSpawnNear('villager',0,tc,4);const nb=scnSpawnNear('hero_nobunaga',0,tc,1);
      ash.concat(nb).forEach((u,i)=>cmdMove(u,(s.x+dx*7.2+(-dy)*(i-6)*0.9)*T,(s.y+dy*7.2+dx*(i-6)*0.9)*T));
      pk.forEach((u,i)=>{const g=i<3?-5:5;cmdMove(u,(s.x+dx*8-dy*g+(i%3-1)*0.5)*T,(s.y+dy*8+dx*g)*T)});
      G.players[1].age=2;S.w=[];S.next=60},
    tick(S){scnRevive(S,'hero_nobunaga',40);if(S.w.length>=6||G.t<S.next)return;S.next=G.t+75;const k=S.w.length+1;
      S.w.push(scnWave(1,[['knight',2+k],['cuirassier',Math.max(0,k-3)],['samurai',Math.floor(k/3)]],tcOf(0)).map(u=>u.id));
      toast(k===1?'다케다 기마대가 돌격해 옵니다!':`다케다 기마대 ${k}번째 돌격!`,true);play('alert')},
    check(S){return S.w.length===6&&S.w.every((_,i)=>scnWaveDone(S,i))?'win':null}},

  {id:'c-final',set:'civ',name:'마지막 시험',civ:null,scene:'age_of_civs',hero:null,learn:'모든 것',dip:'on',
    story:['여러 문명이 고대의 작은 마을에서 함께 출발합니다.','누구와 손잡고, 언제 싸우고, 무엇을 남길지는 이제 당신이 정합니다.','근대에 이르기까지 끝까지 살아남는 문명이 되세요.'],
    brief:'내 문명을 골라 세 문명과 겨룹니다. 외교(D)로 동맹과 교역을 하고, 근대까지 발전한 뒤 모든 문명을 정복하거나 불가사의를 완성해 5분 지키면 이깁니다.',
    opt:{size:96,np:4,mtype:'grass',layout:'ring',diffs:['normal','normal','normal','normal'],wonderWin:true},
    goals:[
      {t:'근대 시대에 들어서기',done:()=>G.players[0].age>=3},
      {t:'모두 정복하거나 불가사의로 승리',done:()=>false},
    ],
    check(S){return null}},

  // ---- 2부 ----
  {id:'c-ansi',set:'civ',part:2,name:'안시성',civ:'korea',scene:'ansi',hero:null,learn:'성벽과 탑으로 버티기',
    story:['645년, 당나라 황제가 대군을 이끌고 고구려로 쳐들어왔습니다.','요동의 성들이 하나씩 무너졌지만, 작은 안시성만은 끝까지 성문을 열지 않았습니다.','당나라 군은 성 앞에 흙산까지 쌓으며 석 달 동안 성을 두드렸습니다.'],
    brief:'성벽과 감시탑으로 둘러싸인 안시성을 12분 동안 지키세요. 당나라 군은 충차와 보병으로 성벽을 부수려 합니다. 무너진 성벽은 일꾼으로 다시 쌓고, 병영에서 궁수·창병을 더 훈련하세요. 성 앞에 흙산(적의 망루)이 올라가면 무너뜨리세요.',
    opt:{size:64,np:2,mtype:'grass',layout:'ring',diffs:['normal','normal']},passive:[1],noHero:[0,1],armyCap:{1:0},names:{1:'당나라'},limit:720,
    goals:[{t:'12분 동안 안시성 지키기',done:()=>G.t>=720},{t:'흙산(적의 망루) 무너뜨리기',show:S=>!!S.mound,done:S=>!!S.mound&&!G.blds.some(b=>b.id===S.mound&&!b.dead)}],
    setup(S){const P=G.players[0];P.age=1;P.tech.add('feudal');P.food=600;P.wood=700;P.gold=300;
      const s=startOf(0),tc=tcOf(0);scnRing(0,s.x,s.y,7.5,[Math.atan2(G.starts[1].y-s.y,G.starts[1].x-s.x)+Math.PI/2],3);
      scnBuildNear('barracks',0,s.x-4,s.y+3);scnBuildNear('blacksmith',0,s.x+3,s.y+3);for(let i=0;i<4;i++)scnBuildNear('house',0,s.x-4+i*2,s.y-4);
      scnSpawnNear('villager',0,tc,5);scnSpawnNear('crossbow',0,tc,8);scnSpawnNear('pikeman',0,tc,6);
      G.players[1].age=1;S.next=60;S.k=0},
    tick(S){if(G.t>=270&&!S.mound){const a=startOf(0),b=startOf(1),l=Math.hypot(b.x-a.x,b.y-a.y),m=scnBuildNear('tower',1,a.x+(b.x-a.x)/l*12,a.y+(b.y-a.y)/l*12);
        if(m){S.mound=m.id;m.maxHp=m.hp=1400;const c=center(m);G.pings.push({x:c.x,y:c.y,t:8});toast('당나라 군이 성 앞에 흙산을 쌓았습니다! 무너뜨리세요',true);play('alert')}}
      if(G.t<S.next)return;S.next+=85;S.k++;const k=S.k,me=tcOf(0);if(!me)return;
      scnWave(1,[['manatarms',1+k],['crossbow',Math.floor(k/2)],['ram',k>=3?1+Math.floor(k/4):0],['knight',Math.max(0,k-5)]],me);
      toast(k===1?'당나라 군이 성벽으로 몰려옵니다':`당나라 ${k}진이 다가옵니다`,true);play('alert')},
    check(S){return G.t>=720?'win':null}},

  {id:'c-gwiju',set:'civ',part:2,name:'귀주대첩',civ:'korea',scene:'gwiju',hero:null,learn:'창병으로 기병 막기',
    story:['1018년, 거란의 소배압이 십만 대군을 이끌고 고려를 쳐들어왔습니다.','강감찬 장군은 강을 막았다 터뜨려 적을 흩어 놓고, 돌아가는 적을 귀주 벌판에서 기다렸습니다.','이 싸움에서 살아 돌아간 거란 군은 수천 명뿐이었다고 전해집니다.'],
    brief:'거란의 기병 부대가 세 번에 나눠 몰려옵니다. 장창병으로 기병을 막고, 석궁병으로 뒤에서 쏘세요. 세 부대를 모두 물리치면 이깁니다. 개마무사로 달아나는 적을 쫓을 수 있습니다.',
    opt:{size:64,np:2,mtype:'grass',layout:'ring',diffs:['normal','normal']},passive:[1],noHero:[0,1],armyCap:{1:0},names:{1:'거란'},
    goals:[{t:'거란 1진 물리치기',done:S=>S.k>=1&&scnWaveDone(S,1)},{t:'거란 2진 물리치기',done:S=>S.k>=2&&scnWaveDone(S,2)},{t:'거란 3진 물리치기',done:S=>S.k>=3&&scnWaveDone(S,3)}],
    setup(S){const P=G.players[0];P.age=1;P.tech.add('feudal');P.food=800;P.wood=500;P.gold=400;
      const s=startOf(0),tc=tcOf(0);scnBuildNear('barracks',0,s.x-4,s.y+3);scnBuildNear('stable',0,s.x+4,s.y+3);for(let i=0;i<5;i++)scnBuildNear('house',0,s.x-5+i*2,s.y-5);
      scnSpawnNear('villager',0,tc,6);const army=scnSpawnNear('pikeman',0,tc,10).concat(scnSpawnNear('crossbow',0,tc,8),scnSpawnNear('gaema',0,tc,4));
      const b=startOf(1),l=Math.hypot(b.x-s.x,b.y-s.y),hx=(s.x+(b.x-s.x)/l*7)*T,hy=(s.y+(b.y-s.y)/l*7)*T;army.forEach((u,i)=>cmdMove(u,hx+((i%6)-2.5)*18,hy+(Math.floor(i/6)-1)*18));
      G.players[1].age=1;S.next=50;S.k=0;S.w={}},
    tick(S){if(S.k>=3||G.t<S.next)return;if(S.k>0&&!scnWaveDone(S,S.k)&&G.t<S.next+80)return;
      S.k++;const k=S.k,me=tcOf(0);if(!me)return;S.next=G.t+70;
      S.w[k]=scnWave(1,[['knight',3+k*2],['scout',4+k],['crossbow',k>=2?3:0]],me).map(u=>u.id);
      toast(['','거란 기병 1진이 들판을 건너옵니다!','거란 2진이 몰려옵니다!','거란의 마지막 부대입니다!'][k],true);play('alert')},
    check(S){return S.k>=3&&[1,2,3].every(i=>scnWaveDone(S,i))?'win':null}},

  {id:'c-jericho',set:'civ',part:2,name:'여리고 성',civ:'israel',scene:'jericho',hero:'joshua',learn:'영웅 기술로 성벽 부수기',
    story:['모세의 뒤를 이은 여호수아가 이스라엘 백성을 이끌고 요단강을 건넜습니다.','눈앞에는 높고 두꺼운 성벽으로 둘러싸인 여리고 성이 있습니다.','성경에 따르면 백성이 이레 동안 성을 돌고 나팔을 불며 외치자 성벽이 무너졌습니다.'],
    brief:'여리고 성은 성벽과 탑으로 둘러싸여 있습니다. 여호수아를 성벽 가까이 데려가 여리고의 나팔(F)을 쓰면 주변 성벽과 건물에 큰 피해를 줍니다. 무너진 틈으로 들어가 여리고의 마을회관을 무너뜨리세요.',
    opt:{size:64,np:2,mtype:'desert',layout:'ring',diffs:['normal','normal']},passive:[1],noHero:[1],armyCap:{1:8},names:{1:'여리고'},
    goals:[{t:'여리고 성벽 뚫기',done:S=>S.walls>0&&G.blds.filter(b=>b.owner===1&&b.type==='wall'&&!b.dead).length<S.walls-3},{t:'여리고 마을회관 무너뜨리기',done:()=>!tcOf(1)}],
    setup(S){const P=G.players[0];P.age=2;P.tech.add('feudal');P.tech.add('castle');P.food=600;P.wood=400;P.gold=400;
      const s=startOf(0),tc=tcOf(0),e=startOf(1);S.walls=scnRing(1,e.x,e.y,7,[],2);
      scnBuildNear('barracks',0,s.x-4,s.y+3);for(let i=0;i<4;i++)scnBuildNear('house',0,s.x-4+i*2,s.y-4);scnSpawnNear('villager',0,tc,4);
      scnSpawnNear('gideon',0,tc,8);scnSpawnNear('slinger',0,tc,8);scnSpawnNear('hero_joshua',0,tc,1);
      scnSpawnNear('spearman',1,tcOf(1),6);scnSpawnNear('archer',1,tcOf(1),4);G.players[1].age=1},
    tick(S){scnRevive(S,'hero_joshua',40)},
    check(S){return tcOf(1)?null:'win'}},
];
// a ring of walls around (cx,cy) at radius r with towers every so often; gates at the given angles. Returns the number of walls.
function scnRing(o,cx,cy,r,gateAngles,towers){
  let n=0;const tw=[];
  for(let a=0;a<Math.PI*2;a+=Math.PI*2/(towers*4))tw.push(a);
  for(let y=Math.floor(cy-r-1);y<=cy+r+1;y++)for(let x=Math.floor(cx-r-1);x<=cx+r+1;x++){
    if(!inb(x,y))continue;const d=Math.hypot(x+.5-cx,y+.5-cy);if(Math.abs(d-r)>0.55)continue;
    for(const q of G.res)if(!q.dead&&q.tx<=x&&x<q.tx+q.w&&q.ty<=y&&y<q.ty+q.h){q.dead=true;occupy(q,false)}
    if(!canPlace('wall',x,y,-1,false))continue;
    const ang=Math.atan2(y+.5-cy,x+.5-cx),near=(A,w)=>Math.abs(Math.atan2(Math.sin(ang-A),Math.cos(ang-A)))<w;
    if(gateAngles.some(A=>near(A,0.12))){placeBld('gate',o,x,y,true);continue}
    if(tw.some(A=>near(A,0.06))&&!G.blds.some(b=>b.type==='tower'&&b.owner===o&&Math.hypot(b.tx-x,b.ty-y)<3)){placeBld('tower',o,x,y,true);continue}
    placeBld('wall',o,x,y,true);n++}
  G.res=G.res.filter(q=>!q.dead);return n;
}
const bldAge=t=>{const m=scnDef();return m&&m.bldAge&&m.bldAge[t]!==undefined?m.bldAge[t]:BD[t].age};

// ---- a picture when my civilization reaches a new age (문명의 시대) ----
const AGE_SCENE=[null,'age_medieval','age_gunpowder','age_modern'];
function ageScene(age){
  if(age>=3)achGet('modern');
  const k=AGE_SCENE[age];if(!k)return;let el=document.getElementById('agescene');
  if(!el){el=document.createElement('div');el.id='agescene';el.setAttribute('role','status');document.body.appendChild(el)}
  el.innerHTML=`<img src="art/scenes/${k}.webp" alt=""><b>${AGE_N[age]}</b><span>${{1:'성벽과 새 무기가 마을을 지킵니다',2:'화약이 전쟁을 바꿉니다',3:'기차와 소총의 시대가 왔습니다'}[age]}</span>`;
  el.className='show';el.onclick=()=>{el.className=''};clearTimeout(el._t);el._t=setTimeout(()=>{el.className=''},4500);
}
// ---- story screen and mission list (문명의 시대 tab) ----
function civMissionStory(i){
  const m=CSCN[i],R=RULESETS.civ,C=m.civ?R.CIV[m.civ]:null;started=false;overlay.hidden=false;
  let pick=null;try{pick=JSON.parse(localStorage.getItem('dawn.civsetup')||'{}').civ}catch(e){}if(!R.CIV[pick])pick=Object.keys(R.CIV)[0];
  overlay.innerHTML=`<div class="card story"><img class="scene" src="art/scenes/${m.scene}.webp" alt="" onerror="this.onerror=null;this.src='art/scenes/age_medieval.webp'">
    <div class="storyrow">${m.hero?`<img class="portrait" src="art/heroes/${m.hero}.webp" alt="">`:''}<div><p class="sub">역사 캠페인 ${i+1} · ${C?C.name:'내 문명 고르기'}</p><h1>${m.name}</h1>${m.story.map(s=>`<p>${s}</p>`).join('')}</div>${m.foe?`<figure class="foe"><img class="portrait" src="art/foes/${m.foe}.webp" alt="${m.foeName} 초상화"><figcaption>상대 · ${m.foeName}</figcaption></figure>`:''}</div>
    ${C?'':`<div class="civpick" role="radiogroup" aria-label="내 문명">${Object.entries(R.CIV).map(([k,c])=>`<label><input type="radio" name="fciv" value="${k}" ${k===pick?'checked':''}><img src="art/emblems/${c.emblem}.webp" alt=""><span>${c.name}</span></label>`).join('')}</div>`}
    <p class="note">${m.brief}</p><div class="row"><button class="go" id="st-go">시작</button><button class="ghost" id="st-back">돌아가기</button></div></div>`;
  $('#st-go').onclick=()=>{audioInit();const f=overlay.querySelector('input[name=fciv]:checked');startMission(i,f?f.value:null,CSCN)};$('#st-back').onclick=()=>showStart('civ');
}
function civCampHTML(){
  const cl=campCleared();
  return`<h2>역사 캠페인</h2>${campDiffHTML()}<div class="ccamp">${CSCN.map((m,i)=>{const open=campOpen(i,CSCN),done=cl.includes(m.id),C=m.civ?RULESETS.civ.CIV[m.civ]:{name:'내 문명'};
    return`${m.part===2&&(i===0||CSCN[i-1].part!==2)?'<h3 class="part2">2부</h3>':''}<div class="cmis${done?' done':''}${open?'':' locked'}"><img src="art/scenes/${m.scene}.webp" alt="" onerror="this.onerror=null;this.src='art/scenes/age_medieval.webp'"><div class="cm"><b>${i+1}. ${m.name}</b>
      <small>${C.name} · ${m.learn}${done?' · 완료':''}</small>${done?`<small class="mstars">${starTxt(starsOf(m.id))}</small>`:''}${open?`<button class="go sm" data-cmis="${i}">${done?'다시 하기':'이야기 보기'}</button>`:'<small>앞 임무를 마치면 열립니다</small>'}</div></div>`}).join('')}</div>
`;
}
function wireCivCamp(root){wireCampDiff(root);root.querySelectorAll('[data-cmis]').forEach(b=>b.onclick=()=>{audioInit();civMissionStory(+b.dataset.cmis)})}

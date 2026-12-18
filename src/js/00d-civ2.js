'use strict';
// ---------- 문명의 시대: 근대, 문명 5개 더, 불가사의, 게르 ----------
{
  const R=RULESETS.civ,U=R.UD,C=RULESETS.classic.UD;
  const hero=(o)=>Object.assign({at:'m',range:0.9,rate:1.4,los:9,bmul:1,time:25,hero:true,desc:'문명의 영웅. 쓰러져도 90초 뒤 마을회관에서 다시 부를 수 있습니다.'},o);
  const first={food:200,gold:200},second={food:400,gold:400};
  Object.assign(U,{
    // 근대 (age 3)
    bayonet:{...U.halberdier,name:'총검병',hp:75,atk:8,at:'m',arm:[1,1],bonus:{cav:22},age:3,desc:'총 끝에 칼을 단 근대 보병. 용기병을 막고 야포를 지킵니다. 소총병에게 약합니다.'},
    rifleman:{...U.musketeer,name:'소총병',hp:55,atk:14,range:6,rate:2.4,arm:[0,1],bonus:{cav:4},age:3,desc:'멀리서 정확하게 쏘는 근대 보병. 근대 전장의 중심입니다. 야포와 용기병에게 약합니다.'},
    dragoon:{...U.cuirassier,name:'용기병',hp:140,atk:13,at:'p',range:3,rate:2,arm:[1,2],bonus:{siege:12,arch:3},age:3,shot:true,desc:'말을 타고 총을 쏘는 근대 기병. 야포와 소총병의 옆을 칩니다. 총검병에게 약합니다.'},
    fieldgun:{...U.cannon,name:'야포',hp:160,atk:22,siege:80,range:9,rate:4.5,speed:30,bonus:{inf:6,siege:12},age:3,desc:'빠르게 다루는 근대 대포. 모여 있는 보병과 건물을 부숩니다. 용기병에게 약합니다.'},
    gatling:{name:'기관포',cls:'siege',hp:160,atk:5,at:'p',arm:[1,4],range:7,rate:0.4,speed:28,los:9,cost:{wood:150,gold:150},time:30,bmul:0,age:3,shot:true,volley:2,bonus:{inf:4,arch:2},desc:'여러 총열을 돌려 쉬지 않고 쏘는 근대 무기. 보병 무리를 막는 데 가장 강합니다. 용기병과 야포에 약합니다.'},
    fishboat:C.fishboat,transport:C.transport,galley:{...C.galley,desc:'활을 쏘는 싸움배. 물가의 유닛·건물과 다른 배를 공격합니다. 물 위에서만 다닙니다.'},
    gercart:{name:'접은 게르',cls:'trade',hp:400,atk:0,at:'m',arm:[2,6],range:0.9,rate:9,speed:44,los:8,cost:{},time:1,bmul:0,age:0,noAtk:true,desc:'접어서 수레에 실은 마을회관. 원하는 곳에서 펼치면 다시 마을회관이 됩니다.'},
    // 중국
    chukonu:{...U.crossbow,name:'연노병',hp:35,atk:4,rate:1.2,range:4,cost:{wood:40,gold:40},volley:3,civ:'china',age:1,desc:'중국 고유 유닛. 한 번에 화살 세 발을 쏘는 연사 석궁. 보병 무리에 강하고 기병에 약합니다.'},
    firelance:{name:'화창병',cls:'inf',hp:65,atk:8,at:'p',arm:[1,0],range:2.5,rate:2.2,speed:54,los:6,cost:{food:70,gold:50},time:15,bmul:0.8,age:2,volley:2,proj:null,bonus:{inf:3},civ:'china',desc:'중국 고유 유닛. 불을 뿜는 창으로 가까운 적 여럿을 태웁니다. 원거리에 약합니다.'},
    hero_guanyu:hero({name:'관우',cls:'inf',hp:520,atk:18,arm:[3,3],speed:62,cost:first,age:1,civ:'china',base:'militia',img:'guan_yu',aura:{cls:['inf'],atk:2,txt:'주변 보병 공격 +2'},skill:{id:'blade',name:'청룡언월도',cd:60,txt:'곁 2칸의 적 모두에게 큰 피해(40).'},bio:'촉한의 장수. 의리와 청룡언월도로 이름을 남긴 전설의 무장입니다.'}),
    hero_zhuge:hero({name:'제갈량',cls:'arch',hp:360,atk:10,at:'p',range:6,rate:1.6,arm:[2,3],speed:60,cost:second,age:2,civ:'china',base:'archer',img:'zhuge_liang',aura:{cls:['all'],arm:1,txt:'주변 아군 방어 +1'},skill:{id:'eastwind',name:'동남풍',cd:120,txt:'9칸 안에서 적이 가장 많이 모인 곳에 불길: 건물 큰 피해, 유닛 피해와 화상.'},bio:'촉한의 군사. 동남풍을 빌려 적벽에서 화공을 성공시켰다고 전해집니다.'}),
    // 일본
    samurai:{...U.manatarms,name:'사무라이',hp:65,atk:10,rate:1.3,arm:[1,1],cost:{food:60,gold:40},bonus:{inf:3},civ:'japan',age:1,desc:'일본 고유 유닛. 빠르게 베는 정예 보병. 고유 유닛과 보병에 강하고 원거리에 약합니다.'},
    ashigaru:{...U.musketeer,name:'아시가루 조총대',hp:40,atk:10,bonus:{cav:8},cost:{food:45,gold:30},time:11,civ:'japan',age:2,desc:'일본 고유 유닛. 싸고 많이 뽑는 조총병. 기병 돌격을 막는 데 좋습니다.'},
    hero_musashi:hero({name:'미야모토 무사시',cls:'inf',hp:450,atk:17,rate:1.0,arm:[2,2],speed:66,cost:first,age:1,civ:'japan',base:'militia',img:'miyamoto_musashi',aura:{cls:['inf'],atk:1,txt:'주변 보병 공격 +1'},skill:{id:'nitou',name:'이도류',cd:70,txt:'8초 동안 두 배로 빠르고 강하게 벱니다.'},bio:'두 자루 칼을 쓴 일본의 검객. 평생 진 적이 없다고 전해집니다.'}),
    hero_nobunaga:hero({name:'오다 노부나가',cls:'arch',hp:420,atk:16,at:'p',range:5,rate:2.2,arm:[2,2],speed:60,cost:second,age:2,civ:'japan',base:'archer',img:'oda_nobunaga',shot:true,aura:{cls:['arch'],atk:2,txt:'주변 원거리 유닛 공격 +2'},skill:{id:'crane',name:'3단 사격',cd:100,txt:'주변 7칸의 원거리 유닛이 10초 동안 쉬지 않고 두 배로 쏩니다.'},bio:'조총을 앞세워 전국 시대를 바꾼 일본의 다이묘.'}),
    // 이집트
    chariot:{name:'전차병',cls:'cav',hp:90,atk:5,at:'p',arm:[1,1],range:4,rate:2,speed:84,los:7,cost:{food:50,wood:50},time:16,bmul:0.4,age:0,bonus:{inf:2},civ:'egypt',desc:'이집트 고유 유닛. 고대부터 뽑는 활 쏘는 전차. 창병에게 약합니다.'},
    mameluke:{...U.knight,name:'맘루크',hp:120,atk:10,arm:[1,2],speed:88,cost:{food:60,gold:70},bonus:{cav:10,arch:2},civ:'egypt',age:2,desc:'이집트 고유 유닛. 다른 기병을 잘 잡는 정예 기병. 극창병에게 약합니다.'},
    hero_ramesses:hero({name:'람세스 2세',cls:'cav',hp:480,atk:13,at:'p',range:5,rate:1.6,arm:[2,3],speed:84,cost:first,age:1,civ:'egypt',base:'chariot',img:'ramesses_ii',aura:{cls:['cav'],arm:1,txt:'주변 기병·전차 방어 +1'},skill:{id:'gale',name:'카데시 돌격',cd:80,txt:'주변 7칸의 기병·전차가 15초 동안 속도·공격 +30%.'},bio:'고대 이집트의 파라오. 카데시 전투에서 전차를 이끌었습니다.'}),
    hero_cleo:hero({name:'클레오파트라',cls:'inf',hp:360,atk:8,arm:[1,2],speed:64,cost:second,age:2,civ:'egypt',base:'villager',img:'cleopatra',aura:{cls:['vil'],spd:0.15,txt:'주변 일꾼 이동 속도 +15%'},skill:{id:'convert',name:'외교',cd:110,txt:'7칸 안의 적 유닛 하나를 내 편으로 만듭니다 (영웅·공성 무기 제외).'},bio:'고대 이집트의 마지막 여왕. 지혜와 외교로 나라를 지켰습니다.'}),
    // 그리스
    hoplite:{...U.spearman,name:'호플리테스',hp:60,atk:5,arm:[2,1],cost:{food:45,wood:25},bonus:{cav:14},civ:'greece',age:0,desc:'그리스 고유 유닛. 큰 방패로 벽을 이루는 창병. 원거리에 버티지만 느립니다.'},
    cataphract:{...U.cuirassier,name:'카타프락트',hp:150,atk:11,arm:[3,3],speed:74,cost:{food:70,gold:70},bonus:{inf:4},civ:'greece',age:2,desc:'그리스(비잔틴) 고유 유닛. 창병도 버티는 중기병. 느리고 비쌉니다.'},
    hero_leonidas:hero({name:'레오니다스',cls:'inf',hp:540,atk:15,arm:[4,4],speed:58,cost:first,age:1,civ:'greece',base:'spearman',img:'leonidas',aura:{cls:['inf'],arm:2,txt:'주변 보병 방어 +2'},skill:{id:'thermo',name:'테르모필레',cd:100,txt:'15초 동안 주변 7칸의 아군이 받는 피해가 절반이 됩니다.'},bio:'스파르타의 왕. 300 용사와 함께 테르모필레를 지켰습니다.'}),
    hero_alex:hero({name:'알렉산드로스',cls:'cav',hp:500,atk:16,arm:[3,3],speed:90,cost:second,age:2,civ:'greece',base:'knight',img:'alexander',aura:{cls:['cav'],atk:2,txt:'주변 기병 공격 +2'},skill:{id:'gale',name:'망치와 모루',cd:100,txt:'주변 7칸의 기병이 15초 동안 속도·공격 +30%.'},bio:'마케도니아의 왕. 그리스에서 인도까지 원정한 정복자입니다.'}),
    // 이스라엘 (성경 시대)
    slinger:{...U.archer,name:'투석병',hp:30,atk:3,range:5,cost:{food:30,wood:20},bonus:{inf:2},civ:'israel',age:0,desc:'이스라엘 고유 유닛. 싸고 멀리 던지는 물맷돌 부대. 보병에 강하고 기병에 약합니다.'},
    gideon:{...U.manatarms,name:'기드온의 용사',hp:60,atk:8,speed:64,cost:{food:50,gold:30},bonus:{siege:6},fear:true,civ:'israel',age:1,desc:'이스라엘 고유 유닛. 횃불과 나팔로 기습하는 용사. 맞은 적은 잠깐 느려집니다.'},
    hero_david:hero({name:'다윗',cls:'arch',hp:380,atk:12,at:'p',range:6,rate:1.4,arm:[1,2],speed:66,cost:first,age:1,civ:'israel',base:'archer',img:'david',aura:{cls:['arch'],atk:2,txt:'주변 원거리 유닛 공격 +2'},skill:{id:'sling',name:'물맷돌',cd:60,txt:'8칸 안의 가장 큰 적(영웅·공성·기병) 하나에게 아주 큰 피해(200).'},bio:'양치기 소년. 물맷돌 하나로 거인 골리앗을 쓰러뜨렸습니다.'}),
    hero_joshua:hero({name:'여호수아',cls:'inf',hp:500,atk:15,arm:[3,3],speed:62,cost:second,age:2,civ:'israel',base:'militia',img:'joshua',aura:{cls:['all'],spd:0.1,txt:'주변 아군 이동 속도 +10%'},skill:{id:'jericho',name:'여리고의 나팔',cd:120,txt:'주변 7칸의 적 건물에 아주 큰 피해(500), 성벽·성문은 무너뜨림(1000).'},bio:'모세의 뒤를 이은 지도자. 나팔 소리로 여리고 성을 무너뜨렸습니다.'}),
  });
  // shot flag for Nobunaga is read from his UD entry
  Object.assign(R.CIV,{
    china:{name:'중국',short:'중국',emblem:'china',uu:'chukonu',uuAt:'barracks',uu2:'firelance',uu2At:'castle',heroes:['hero_guanyu','hero_zhuge'],bon:['인구 한도 75 → 100','연구 비용 −15%'],tag:'많은 사람과 발명',wonder:'great_wall'},
    japan:{name:'일본',short:'일본',emblem:'japan',uu:'samurai',uuAt:'barracks',uu2:'ashigaru',uu2At:'castle',heroes:['hero_musashi','hero_nobunaga'],bon:['보병 공격 속도 +20%','성·탑 짓는 속도 +50%'],tag:'정예 근접전과 조총',wonder:'himeji'},
    egypt:{name:'이집트',short:'이집트',emblem:'egypt',uu:'chariot',uuAt:'barracks',uu2:'mameluke',uu2At:'castle',heroes:['hero_ramesses','hero_cleo'],bon:['농장 식량 +50%','건물 짓는 속도 +25%'],tag:'나일과 건축',wonder:'pyramid'},
    greece:{name:'그리스',short:'그리스',emblem:'greece',uu:'hoplite',uuAt:'barracks',uu2:'cataphract',uu2At:'castle',heroes:['hero_leonidas','hero_alex'],bon:['창 보병 방어 +2','연구 속도 +25%'],tag:'밀집 대형과 학문',wonder:'parthenon'},
    israel:{name:'이스라엘',short:'이스라엘',emblem:'israel',uu:'slinger',uuAt:'barracks',uu2:'gideon',uu2At:'barracks',heroes:['hero_david','hero_joshua'],bon:['같은 병종 5명 이상 모이면 방어 +1','영웅 기술 대기 시간 −25%'],tag:'믿음과 지파의 결속',wonder:'solomon_temple'},
  });
  R.CIV.korea.wonder='cheomseongdae';R.CIV.mongol.wonder='karakorum_1';
  R.CIV.mongol.bon=['기병 이동 속도 +15%','마을회관을 게르로 접어 옮길 수 있음'];
  // 근대 and the wonder
  Object.assign(R.TD,{
    modern:{name:'근대',at:'tc',age:2,cost:{food:1000,gold:600},time:70,ageUp:3,req:o=>builtTypes(o,['castle','siege','market','blacksmith'])>=2,reqTxt:'성·공성 작업장·시장·대장간 중 2종',desc:'소총병·총검병·용기병·야포와 기관포(공성 작업장)가 열립니다. 갖고 있던 병사는 새 병종으로 바뀝니다.'},
  });
  Object.assign(R.BD,{
    wonder:{name:'불가사의',w:5,h:5,hp:5000,cost:{food:800,wood:800,gold:600},time:240,los:8,age:2,desc:'문명의 상징. 완성하면 문명 효과가 생기고, 5분 동안 지키면 승리합니다(불가사의 승리를 켠 판).'},
    temple:{name:'사원',w:3,h:3,hp:1800,cost:{wood:175,gold:100},time:50,los:6,age:1,desc:'유물을 모시는 곳. 병사가 유물을 들고 오면 모시고, 유물마다 금이 조금씩 들어옵니다. 유물 4개를 3분 동안 지키면 승리(유물 승리를 켠 판).'},
  });
  R.BD.siege={...R.BD.siege,train:['ram','gatling'],desc:'충차(중세)·화포(화약 시대)·야포(근대)와 근대의 기관포를 만듭니다.'};
  R.BUILD_PAGES=[R.BUILD_PAGES[0],R.BUILD_PAGES[1],R.BUILD_PAGES[2].concat('wonder','temple')];
  R.AGE_N=['고대','중세','화약 시대','근대'];
  for(const [k,t] of [['militia','manatarms'],['spearman','bayonet'],['archer','rifleman'],['knight','dragoon'],['ram','fieldgun']])R.LINES[k].push(t);
}
// what each civilization's wonder does once it stands
const WONDER_FX={korea:'모든 연구 30% 빠름',china:'성벽 체력 +50%',japan:'주변 10칸 아군 방어 +2',mongol:'기병 생산 30% 빠름',egypt:'인구 한도 +25',greece:'모든 유닛 공격 +1',israel:'주변 10칸 아군 체력이 천천히 회복'};
const WONDER_NAME={cheomseongdae:'첨성대',great_wall:'만리장성',himeji:'히메지 성',karakorum_1:'카라코룸',pyramid:'피라미드',parthenon:'파르테논',solomon_temple:'솔로몬 성전'};
const wonderOf=o=>G.blds.find(b=>b.owner===o&&b.type==='wonder'&&!b.dead&&b.built>=1);

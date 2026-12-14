'use strict';
// ---------- 문명의 시대 (civ rule set) ----------
// Ages: 고대 → 중세 → 화약 시대 (근대 comes later). Common units belong to upgrade lines:
// reaching a new age turns every unit of a line into its next tier.
{
  const C=RULESETS.classic,U=C.UD;
  const ud={
    villager:U.villager,
    militia:{...U.militia,age:0,desc:'튼튼한 근접 보병. 건물을 잘 부수고 창병을 이깁니다. 궁수에게 약합니다. 중세에 중보병이 됩니다.'},
    manatarms:{...U.militia,name:'중보병',hp:65,atk:9,arm:[2,1],age:1,desc:'갑옷을 두른 근접 보병. 창병과 건물에 강하고 원거리에 약합니다.'},
    spearman:{...U.spearman,age:0,desc:'값싼 대기병 보병. 기병에게 큰 피해를 줍니다. 중세에 장창병, 화약 시대에 극창병이 됩니다.'},
    pikeman:{...U.spearman,name:'장창병',hp:55,atk:5,bonus:{cav:18},age:1,desc:'긴 창으로 기병을 막습니다. 원거리·중보병에게 약합니다.'},
    halberdier:{...U.spearman,name:'극창병',hp:65,atk:6,arm:[1,0],bonus:{cav:24},age:2,desc:'화약 시대의 대기병 보병. 흉갑기병도 막아 냅니다.'},
    archer:{...U.archer,age:0,desc:'보병을 멀리서 제압합니다. 기병에게 약합니다. 중세에 석궁병, 화약 시대에 조총병이 됩니다.'},
    crossbow:{...U.archer,name:'석궁병',hp:35,atk:6,arm:[0,0],age:1,desc:'단단한 화살로 보병을 잡습니다. 기병에게 약합니다.'},
    musketeer:{...U.archer,name:'조총병',hp:45,atk:12,arm:[0,1],range:5,rate:3,bmul:0.4,bonus:{cav:3},cost:{food:50,gold:45},time:14,age:2,shot:true,desc:'느리지만 한 방이 강한 총. 갑옷도 뚫고 기병에게도 버팁니다. 가까이 붙은 근접 보병에 약합니다.'},
    scout:{...U.scout,age:1},
    knight:{...U.knight,age:1,desc:'중세의 중기병. 원거리와 공성 무기에 강하고 창병에게 약합니다. 화약 시대에 흉갑기병이 됩니다.'},
    cuirassier:{...U.knight,name:'흉갑기병',hp:150,atk:12,arm:[2,3],age:2,desc:'쇠 갑옷을 입은 화약 시대 기병. 조총병과 화포를 덮칩니다. 극창병에게 약합니다.'},
    ram:{...U.ram,age:1},
    cannon:{name:'화포',cls:'siege',hp:140,atk:16,siege:70,at:'p',arm:[0,6],range:8,rate:5,speed:26,los:9,cost:{wood:150,gold:150},time:28,bmul:0,age:2,proj:'stone',bonus:{inf:4},desc:'멀리서 건물과 모여 있는 보병을 부숩니다. 기병에게 약합니다.'},
    cart:U.cart,
    // 한국
    gaema:{name:'개마무사',cls:'cav',hp:140,atk:9,at:'m',arm:[2,5],range:0.9,rate:1.8,speed:70,los:6,cost:{food:70,gold:70},time:20,bmul:0.6,age:1,bonus:{arch:3,inf:1},civ:'korea',desc:'한국 고유 유닛. 말까지 갑옷을 입힌 중기병으로 화살에 아주 강합니다. 느리고 창병에게 약합니다.'},
    hwacha:{name:'화차',cls:'siege',hp:90,atk:6,at:'p',arm:[0,4],range:7,rate:5,speed:30,los:9,cost:{wood:120,gold:100},time:24,bmul:0.2,age:2,volley:6,bonus:{inf:3,arch:3},civ:'korea',desc:'한국 고유 유닛. 신기전 로켓을 한꺼번에 쏘아 모여 있는 적을 휩씁니다. 기병에게 약합니다.'},
    // 몽골
    mangudai:{name:'망구다이',cls:'cav',hp:75,atk:7,at:'p',arm:[0,1],range:4,rate:1.8,speed:90,los:8,cost:{wood:55,gold:65},time:18,bmul:0.3,age:1,bonus:{siege:4,inf:1},civ:'mongol',desc:'몽골 고유 유닛. 달리면서 활을 쏘는 정예 궁기병. 공성 무기를 잘 잡고 창병·극창병에 약합니다.'},
    keshik:{name:'케식',cls:'cav',hp:150,atk:11,at:'m',arm:[2,2],range:0.9,rate:1.6,speed:88,los:7,cost:{food:80,gold:70},time:20,bmul:0.6,age:2,bonus:{arch:3,siege:8},civ:'mongol',desc:'몽골 고유 유닛. 칸을 지키는 빠른 중기병. 조총병과 화포를 덮칩니다. 극창병에게 약합니다.'},
    // 영웅 (base = the sprite they are drawn as)
    hero_eulji:{name:'을지문덕',cls:'inf',hp:420,atk:14,at:'m',arm:[3,3],range:0.9,rate:1.4,speed:62,los:8,cost:{food:200,gold:200},time:25,bmul:1,age:1,hero:true,desc:'문명의 영웅. 쓰러져도 90초 뒤 마을회관에서 다시 부를 수 있습니다.',civ:'korea',base:'militia',img:'eulji_mundeok',
      aura:{cls:['arch'],atk:1,txt:'주변 원거리 유닛 공격 +1'},skill:{id:'salsu',name:'살수대첩',cd:90,txt:'주변 7칸의 적이 10초 동안 절반 속도로 느려지고 계속 피해를 입습니다.'},
      bio:'고구려의 장군. 수나라 대군을 살수(청천강)로 끌어들여 크게 물리쳤습니다.'},
    hero_yi:{name:'이순신',cls:'inf',hp:480,atk:16,at:'m',arm:[3,4],range:0.9,rate:1.4,speed:62,los:9,cost:{food:400,gold:400},time:30,bmul:1,age:2,hero:true,desc:'문명의 영웅. 쓰러져도 90초 뒤 마을회관에서 다시 부를 수 있습니다.',civ:'korea',base:'militia',img:'yi_sunsin',
      aura:{cls:['arch','siege'],rng:1,txt:'주변 원거리·공성 유닛 사거리 +1'},skill:{id:'crane',name:'학익진',cd:100,txt:'주변 7칸의 원거리·공성 유닛이 10초 동안 두 배로 빠르게 쏩니다.'},
      bio:'조선의 수군 장수. 학이 날개를 펼친 듯한 학익진으로 적을 에워싸 물리쳤습니다.'},
    hero_genghis:{name:'칭기즈칸',cls:'cav',hp:440,atk:13,at:'p',arm:[2,3],range:5,rate:1.6,speed:94,los:9,cost:{food:200,gold:200},time:25,bmul:0.4,age:1,hero:true,desc:'문명의 영웅. 쓰러져도 90초 뒤 마을회관에서 다시 부를 수 있습니다.',civ:'mongol',base:'horsearcher',img:'genghis_khan',
      aura:{cls:['cav'],spd:0.1,txt:'주변 기병 이동 속도 +10%'},skill:{id:'gale',name:'질풍',cd:90,txt:'주변 7칸의 기병이 15초 동안 속도·공격 +30%.'},
      bio:'초원의 부족들을 하나로 묶어 몽골 제국을 세운 칸.'},
    hero_subutai:{name:'수부타이',cls:'cav',hp:520,atk:16,at:'m',arm:[3,3],range:0.9,rate:1.6,speed:90,los:10,cost:{food:400,gold:400},time:30,bmul:0.6,age:2,hero:true,desc:'문명의 영웅. 쓰러져도 90초 뒤 마을회관에서 다시 부를 수 있습니다.',civ:'mongol',base:'knight',img:'subutai',
      aura:{cls:['cav'],atk:1,txt:'주변 기병 공격 +1'},skill:{id:'flank',name:'대우회',cd:120,txt:'주변 7칸의 기병이 20초 동안 적에게 보이지 않아 공격받지 않습니다.'},
      bio:'칭기즈칸의 맹장. 먼 길을 돌아 적의 뒤를 치는 기동전의 달인이었습니다.'},
  };
  const bd={...C.BD,
    barracks:{...C.BD.barracks,desc:'검사·창병·궁수 계열을 훈련합니다. 시대가 오르면 새 병종으로 바뀝니다.'},
    stable:{...C.BD.stable,desc:'경기병과 기사 계열을 훈련합니다.'},
    siege:{...C.BD.siege,age:1,desc:'충차(중세)와 화포(화약 시대)를 만듭니다.'},
    castle:{...C.BD.castle,train:[],desc:'화약 시대의 요새. 화살을 여러 발 쏘고, 문명의 후반 고유 유닛을 만듭니다.'},
    tc:{...C.BD.tc,desc:'일꾼 생산·시대 발전·영웅 부르기. 모든 자원을 받고, 적이 오면 화살을 쏩니다.'},
  };
  const td={...C.TD,
    feudal:{...C.TD.feudal,name:'중세 시대',desc:'장창병·석궁병·중보병, 대장간·마구간·감시탑·성벽, 첫째 영웅이 열립니다. 갖고 있던 병사는 새 병종으로 바뀝니다.'},
    castle:{...C.TD.castle,name:'화약 시대',reqTxt:'대장간·마구간·감시탑 중 2종',desc:'조총병·극창병·흉갑기병·화포, 성과 후반 고유 유닛, 둘째 영웅이 열립니다. 갖고 있던 병사는 새 병종으로 바뀝니다.'},
  };
  const civ={
    korea:{name:'한국',short:'한국',emblem:'korea',uu:'gaema',uuAt:'stable',uu2:'hwacha',uu2At:'castle',heroes:['hero_eulji','hero_yi'],bon:['성벽·성문·탑·성 체력 +30%','원거리 유닛·탑 사거리 +1'],tag:'성을 지키고 활로 이긴다'},
    mongol:{name:'몽골',short:'몽골',emblem:'mongol',uu:'mangudai',uuAt:'stable',uu2:'keshik',uu2At:'castle',heroes:['hero_genghis','hero_subutai'],bon:['기병 이동 속도 +15%','마구간 생산 20% 빠름'],tag:'초원을 달리는 기마 군단'},
  };
  RULESETS.civ={UD:ud,BD:bd,TD:td,CIV:civ,AGE_N:['고대','중세','화약 시대'],BUILD_PAGES:C.BUILD_PAGES,
    LINES:{militia:['militia','manatarms','manatarms'],spearman:['spearman','pikeman','halberdier'],archer:['archer','crossbow','musketeer'],knight:[null,'knight','cuirassier'],ram:[null,'ram','cannon']}};
}

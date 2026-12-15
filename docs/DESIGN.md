# 설계 메모

## 규칙
- 승리: 다른 편 부족의 마을회관을 모두 파괴. 패배: 내 마을회관이 모두 무너짐.
- 인구 한도 부족당 최대 75. 시대: 암흑 → 봉건 → 성주.

## 구조
- **시뮬레이션 좌표:** 직교 타일 공간(타일 1칸 = `T` = 32px). 렌더링만 아이소메트릭(64×32 마름모)으로 투영합니다 (`isoT`, `isoW`, 역변환 `screenToWorld`).
- **맵:** `setMap()`이 크기에 맞춰 A* 배열, 안개, 미니맵 이미지를 다시 할당합니다. 지형은 512px 청크로 지연 베이킹하고 LRU(44개)로 캐시합니다.
- **길찾기:** A*. 성문은 주인·동맹만 통과(`PO`). 도달 불가 목표는 `o.unr`에 기억해 반복 탐색을 막고, 재탐색 간격은 거리에 비례합니다.
- **유닛 간격:** 공간 해시 기반 분리. 밀어내는 힘은 프레임 시간에 비례해 상한을 둡니다.
- **AI:** 부족마다 `G.ais[o]`, 난이도 `G.aiDiff[o]`. 편 판정은 `G.team`(혼자 = 100+i)과 `ally`/`foe`.
- **저장:** localStorage(자동 + 3칸)와 저장 코드. 이전 버전 저장 코드를 계속 불러올 수 있어야 하며 `tests/saves.test.mjs`로 확인합니다.
- **입력:** 마우스·키보드와 터치를 모두 처리합니다. 터치 모드는 `body.touch` 클래스로 켜지고, `pointer:coarse` 감지 또는 첫 터치 입력 시 자동으로 전환됩니다(설정 `dawn.touch`: auto/on/off).

## 규칙 묶음 (클래식 / 문명의 시대)
- `00b-rules.js`: `RULESETS.classic`은 불러올 때의 원래 표(UD·BD·TD·CIV·AGE_N·BUILD_PAGES)를 그대로 떠 둔 것. `applyRules(key)`가 이 공용 표들의 내용을 통째로 바꿔 끼움(다른 코드는 표를 그대로 읽음). `newGame(opt.rules)`·`deserialize(S.rules)`·`showStart()`(클래식으로 되돌림)에서 부름.
- `00c-civ.js`: 문명의 시대 표. `LINES`(병종 계열: 시대별 단계)가 있으면 `trainOf`가 시대에 맞는 단계를 보여 주고, 시대가 오르면 `upgradeLines`가 기존 유닛·대기열을 새 단계로 바꿈. `lineBase(t)`로 계열 이름을 얻음(AI 가중치).
- 영웅(`04b-heroes.js`): `UD[t].hero` + `aura`(cls·atk/rng/arm/spd) + `skill`(salsu·crane·gale·flank). `heroTick`이 0.5초마다 `u.buf`(오라)와 화상 피해를 계산, 기술은 `u.eff`(slowT·burnT·rapidT·rushT·hideT). `atkOf/rangeOf/armOf/speedOf/rateOf`가 buf·eff를 반영. 숨은 유닛(hideT)은 acquire·탑·AI 인식·내 화면에서 빠짐. 쓰러지면 `P.heroT[t]`에 90초.
- 그림: `08-render.js`의 `VARIANT`(새 병종을 기존 그림의 변형으로, `bc`=몸 색), `drawCannon`·`drawHwacha`·`drawChariot`·`drawGer`, 영웅은 금색 고리 + 깃발(`VARIANT_HERO`).
- 근대(`TD.modern`, 00d-civ2.js): LINES 4단계. AI는 `TD.modern`이 있을 때만 화약 → 근대로 감(클래식에는 없음).
- 불가사의(`BD.wonder`, 5×5): 그림은 `art/wonders/<CIV.wonder>.webp`를 발판에 맞춰 그림(투명 가장자리는 미리 잘라 둠). `wonderTick`이 `G.wfx[civ]`(효과 켜진 부족)와 승리 타이머(`b.wT`, 300초, `G.opt.wonderWin`)를 관리하고 `#wbar`에 남은 시간 표시.
- 외교(`04c-diplomacy.js`, `G.dip`): 문명의 시대에서 모든 팀이 '혼자'이고 `opt.dip!=='off'`일 때 켜짐. `ally`/`foe`가 팀 대신 `G.dip.st`(peace·war·ally)를 봐서, 전투·탑·시야·AI 목표가 모두 전쟁 상대만 고름(평화 = 서로 무시).
  - `dipTick`(2초마다): 관계 점수 `rel`(대칭)을 국경(건물 10칸·남의 땅의 군대), 성향(`mood`, 4분 유예 뒤), 악명(`inf`, `dipKill`에서 쌓이고 0.994배씩 줄어듦, 침략자에게 반격하면 30%), 불가사의, 교역(`dipTrade`), 공동의 적으로 바꾸고, 원인을 `why`에 쌓아 외교 창 이유 표시에 씀.
  - AI 결정: 전쟁 기준 `-35-(1-mood)*35`. 기준+15에서 경고, 30초 뒤 선포(동시 전쟁 1개, 호전적이면 2개). 전쟁 150초 뒤 지치면 평화(나에게는 제안), 60 이상 90초 유지면 동맹. 선포하면 피해자의 동맹이 함께 참전.
  - AI 쪽: 지식(kb)은 동맹이 아닌 모든 건물을 기억, 공격 물결은 전쟁 상대가 있을 때만, 물결 간격은 성향에 따라 0.7~1.3배, 시장이 있으면 교역 수레 2~3대를 관계 좋은 문명의 시장으로 보냄.
  - 승리: `dipCheckWin` — 남은 상대가 없으면 승리, 모두 동맹이면 `coop`일 때 승리·아니면 30초 뒤 모두 전쟁(`D.final`). 불가사의 승리는 내 것(또는 coop일 때 동맹 것)만.
- 역사 캠페인(`13b-civcamp.js`, `CSCN`): 클래식 캠페인 엔진을 같이 씀. `scnFind(id)`가 SCN·CSCN 어느 쪽인지와 순서를 돌려주고, `startMission(i,civ,list)`가 `set:'civ'`면 `rules:'civ', dip:'off'`로 시작. 임무 옵션: `names`(적 이름 → `G.names`, `nameOf`가 씀), `noHero`(AI 영웅 끔), `bldAge`(`bldAge(t)`로 건물 시대 조정), `scene`·`hero`·`story`(이야기 화면 `civMissionStory`). `scnWall(a,b,gap,w)`는 두 시작점 사이에 바다 띠를 그리고 가운데 길목만 남긴 뒤 지형을 다시 굽습니다. 우두머리 유닛은 `boss:true`(물맷돌이 우선, 외교로 못 데려옴).
- 몽골 게르: `foldGer(tc)` → `gercart` 유닛, `unfoldGer(cart)` → 체력 비율 유지한 마을회관. 게르 수레가 있으면 멸망 판정에서 마을회관이 있는 것으로 봄.

## 문명
- `CIV`(00-data.js): 보너스 설명, 고유 유닛(`uu`)과 훈련 건물(`uuAt`). `trainOf(b)`가 건물별 훈련 목록에 고유 유닛을 붙임.
- 보너스 적용 위치: 시작 시 `applyCivStart`(사거리·채집·농장 → P.m, 저장에 포함), `spawnUnit`(기병 체력), `placeBld`(건물 체력), `calcDmg`(건물 화살), `updBld`(생산 시간), 교역 수익·시장 시세.
- 이전 저장(civ 없음)은 문명 없이 그대로 불러옴.

## AI
- `aiSense`: 자기 유닛·건물 시야(los+1) 안의 적만 인식. 본 적 건물 id를 `ai.kb`에 기억(파괴되면 지움), 본 병종 수는 `ai.seen`에 서서히 감쇠하며 기억. 같은 팀 AI끼리 `kb` 공유.
- 정찰(`aiScout`): 12칸 격자를 가까운 미방문 칸부터 방문, 체력 35% 아래면 귀환. 적 마을회관을 다 찾으면 정찰 종료.
- 습격(`aiRaid`, 보통·어려움): 기병 3기 이상이 쉬고 있으면 알려진 자원 창고로 보내 일꾼을 노림. 체력 절반 이하·80초 경과 시 귀환.
- 공격(`aiLaunch`/`aiWatchAttack`): 알려진 마을회관 우선, 모르면 먼 미탐색 칸으로 수색 진군. 10명 이상이면 40%를 측면 지점으로 우회. 전투 중 아군 전력(체력×공격/속도)이 적 유닛+방어 건물 전력에 크게 밀리면 후퇴, 50초 뒤 재공격. 같은 팀 AI에게 목표를 알려 합류(`ai.join`).
- 캠페인용 플래그: `ai.noWave`(공격·습격 안 함), `ai.armyCap`(군대 상한).

## 캠페인
- `SCN`(13-campaign.js): 임무마다 `opt`(newGame 옵션), `setup`, `goals`, `tick`, `check`(win/실패 이유), `onKill`, `limit`(제한 시간), `noTc`(마을회관 없이 시작).
- 진행 상태 `G.scn`은 저장 코드에 포함. 완료 기록은 localStorage `dawn.campaign`.

## PWA
- `src/manifest.webmanifest`, `src/sw.js`(빌드 시 해시로 캐시 이름 지정), `src/icons/`(`scripts/make-icons.mjs`로 생성).
- 서비스 워커: 페이지는 네트워크 우선(오프라인이면 캐시), 아이콘·폰트는 캐시 우선. http(s)로 열 때만 등록되고, 아티팩트 빌드에는 포함되지 않음.

## 밸런스 (헤드리스 아레나, 동일 자원 약 1200, 15쌍 × 4회)
- 결과 상성: 검사 > 창병 > 기병(경기병·기사) > 궁수 > 보병.
- 고유 유닛: 궁기병은 보병·궁수에 강하고 창병·기병에 약함 / 척후병은 궁수·장궁병 전용 / 방패병은 궁수·창병에 강하고 검사·기병에 약함 / 낙타 기병은 기병·궁수에 강하고 보병에 약함 / 투창병은 값싼 대기병.
- 기사는 창병에게만 약한 고급 유닛, 장궁병은 기병에 약함.
- 상성 툴팁은 비용과 사거리(×1.4)를 반영해 유불리를 판정합니다.

## 다음 후보
- 대안 승리 조건(불가사의·유물), AI 문명별 전략.
- 배와 해전, 지형 고저차, 낮밤, 캠페인 임무 추가.
- 실기기 터치 감도 조정, 캠페인 난이도 선택.

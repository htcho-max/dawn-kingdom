# 새벽의 왕국

브라우저에서 바로 돌아가는 아이소메트릭 실시간 전략(RTS) 게임입니다. 자원을 모으고, 시대를 발전시키고, 군대를 키워 적 부족의 마을회관을 무너뜨리면 승리합니다.

- 외부 라이브러리, 이미지, 오디오 파일이 없습니다. 그래픽(스프라이트·지형)과 효과음은 모두 코드로 생성합니다.
- 컴퓨터(마우스·키보드)와 태블릿(터치) 모두 지원합니다.
- 맵 크기 3종, 부족 2~8, 팀 직접 구성, 부족별 AI 난이도, 지형 6종.
- 문명 5종(보너스 + 고유 유닛), 정찰·습격·후퇴·협공하는 AI, 캠페인 6개 임무.
- 홈 화면에 앱으로 설치하고 오프라인으로 할 수 있습니다(PWA).
- **문명의 시대 (베타)**: 주소 끝에 `?beta`를 붙여 열면 시작 화면에 탭이 생깁니다. 7개 문명(한국·중국·일본·몽골·이집트·그리스·이스라엘), 영웅 14명, 고대~근대, 불가사의 승리, 외교(평화·동맹·전쟁, D키), 역사 캠페인 8개(다윗과 골리앗부터 마지막 시험까지).

## 바로 해 보기

```bash
npm run build      # dist/index.html 생성
open dist/index.html   # 또는 브라우저로 파일을 직접 열기
```

`main` 브랜치에 push하면 GitHub Pages에 자동 배포됩니다(아래 "배포" 참고).

## 개발

필요한 것: Node.js 20 이상.

```bash
npm ci
npx playwright install chromium   # 처음 한 번 (테스트용 브라우저)
```

개발 중에는 빌드 없이 `src/index.html`을 브라우저로 열면 됩니다. 스크립트 파일을 순서대로 불러오므로 수정 후 새로고침만 하면 반영됩니다.

| 명령 | 하는 일 |
| --- | --- |
| `npm run build` | `src/`를 하나의 HTML로 묶어 `dist/index.html`, `dist/artifact.html` 생성 |
| `npm test` | 빌드 후 묶인 파일로 전체 테스트 |
| `npm run test:src` | 묶지 않은 원본(`src/index.html`)으로 전체 테스트 |
| `npm run serve` | `dist/`를 로컬 서버로 띄우기 (http://localhost:8080, 앱 설치·오프라인 확인용) |
| `node tools/arena.mjs` | 고유 유닛 밸런스 아레나 (빌드 후, 문명의 시대는 `RULES=civ`) |

### 폴더 구조

```
src/
  index.html          화면 뼈대 (HUD, 패널, 오버레이)
  style.css           스타일 (터치 모드 포함)
  js/                 게임 코드 — 번호 순서대로 불러옴
    00-data.js        상수, 유닛·건물·연구·지형 데이터 (클래식)
    00b-rules.js      규칙 묶음 바꿔 끼우기 (클래식 / 문명의 시대)
    00c-civ.js        문명의 시대 데이터: 병종 계열, 한국·몽골, 영웅
    00d-civ2.js       문명의 시대 데이터: 근대, 문명 5개, 영웅 10명, 불가사의
    01-utils.js       유틸, 연구 효과가 반영된 능력치
    02-pathfinding.js A* 길찾기
    03-world.js       맵 생성 (지형 6종, 시작 위치, 자원 배치)
    04-simulation.js  엔티티, 명령, 전투, 유닛·건물 갱신, 주둔, 교역, 시장, 시야
    04b-heroes.js     영웅(부르기·오라·기술·AI), 불가사의 효과·승리, 몽골 게르
    04c-diplomacy.js  외교: 관계 점수, 평화·전쟁·동맹, AI 결정, 외교 창
    13b-civcamp.js    문명의 시대 역사 캠페인(CSCN), 이야기 화면
    05-ai.js          컴퓨터 부족 AI
    06-step.js        시뮬레이션 한 틱
    07-sprites.js     아이소메트릭 투영, 스프라이트 생성
    08-render.js      지형 베이킹, 월드 렌더링, 미니맵
    09-input.js       마우스·키보드·터치 입력
    10-sound.js       합성 효과음
    11-save.js        저장 / 불러오기 / 저장 코드
    12-ui.js          명령 패널, 정보창, 목표 안내
    13-campaign.js    캠페인 임무 6개 (목표·스크립트·승패)
    14-screens.js     시작 화면(자유 대전·캠페인), 일시정지, 결과 리포트
    15-main.js        게임 루프, 테스트용 훅(window.__rts)
  sw.js · manifest.webmanifest · icons/   앱 설치·오프라인(PWA)
  art/                초상화·문장·불가사의·장면 (WebP, 원본은 art-src/에 두고 git에서 제외)
scripts/build.mjs     번들러 (의존성 없음)
scripts/make-icons.mjs 앱 아이콘 생성 (Playwright 필요)
tools/arena.mjs       병종 밸런스 아레나 (같은 비용 군대끼리 대결)
tools/art/            나노바나나 그림 배경 지우기·줄이기 (Python, Pillow·numpy)
tests/                Playwright + node:test 테스트
docs/                 설계 메모, 변경 이력
```

모든 `src/js` 파일은 하나의 스코프를 공유합니다. 개발 시에는 일반 `<script>`로 전역 스코프에서, 빌드 시에는 하나의 strict IIFE로 묶여 실행됩니다. 그래서 **파일 최상위에서 실행되는 코드는 앞 번호 파일에 정의된 것만 사용해야** 합니다. 함수 안에서 참조하는 것은 순서와 무관합니다. 새 파일을 추가하면 `src/index.html`의 `build:js` 블록에 순서대로 넣으세요.

### 테스트

`tests/`의 테스트는 헤드리스 Chromium에서 게임을 띄우고 `window.__rts` 훅으로 시뮬레이션을 빠르게 돌려 검증합니다.

- `boot` — 원본·빌드 모두 오류 없이 시작
- `ai` — AI가 15분 안에 시대 발전·경제·군대 구성
- `maps` — 지형 6종 × 맵 크기에서 모든 마을회관이 서로 도달 가능
- `gameplay` — 성 유닛·투석기, 교역 수레 수익, 저장 코드 왕복, 팀 구성 검증
- `saves` — v5·v6·v8에서 내보낸 저장 코드가 계속 불러와짐 (`tests/fixtures/`)
- `touch` — 탭, 두 번 탭, 팬, 핀치, 범위 선택, 부대 지정, 건설 확인, 길게 누르기, 가장자리 스크롤
- `civs` — 문명 보너스·고유 유닛·저장
- `campaign` — 임무 시작, 1번 임무 완료·해금·중간 저장, 습격 임무 패배 조건
- `pwa` — manifest·아이콘, 서비스 워커, 오프라인 실행
- `ai`(추가) — AI가 본 것만 알고 정찰로 적을 찾음
- `civmode` — 문명의 시대: 병종 단계 업그레이드, 영웅 부르기·기술·재소환, 숨기·연사, AI 18분, 베타 탭

저장 형식을 바꿀 때는 기존 fixture가 계속 통과하는지 꼭 확인하고, 새 버전의 저장 코드를 fixture로 추가하세요.

## 배포

- **GitHub Pages:** `main`에 push하면 `.github/workflows/pages.yml`이 빌드해 배포합니다. 저장소 Settings → Pages → Source를 **GitHub Actions**로 한 번 설정해야 합니다.
- **Claude 아티팩트:** `dist/artifact.html`은 아티팩트로 게시하기 위한 본문 조각입니다. 빠른 미리보기·공유용으로 계속 쓸 수 있습니다.
- **CI:** push·PR마다 `.github/workflows/ci.yml`이 빌드된 파일과 원본 모두로 테스트합니다.

## 조작 요약

| 컴퓨터 | 태블릿 | 동작 |
| --- | --- | --- |
| 좌클릭 / 드래그 | 탭 / 길게 누른 뒤 끌기 | 선택 / 범위 선택 |
| 우클릭 | 선택 후 탭 | 이동·채집·건설·공격 |
| 더블클릭 | 두 번 탭 | 같은 종류 선택 |
| A + 클릭 | 빈 땅 길게 누르기 | 공격 이동 |
| 방향키·가장자리·휠 | 한 손가락 끌기·두 손가락 핀치 | 시야 이동·확대 |
| Ctrl+숫자 / 숫자 | 오른쪽 부대 버튼 길게 / 탭 | 부대 지정 / 불러오기 |

전체 조작법은 게임 안의 일시정지 → 도움말에 있습니다.

변경 이력은 [docs/CHANGELOG.md](docs/CHANGELOG.md), 설계 메모는 [docs/DESIGN.md](docs/DESIGN.md)를 참고하세요.

# 별 인격사전 — 림버스 컴퍼니 수감자 인격 도감

림버스 컴퍼니 수감자 12명의 인격 **200종**을 별(★) 등급별로 엮은 인터랙티브 웹사전입니다.
설치도, 서버도, 인터넷 연결도 필요 없습니다. `index.html`을 브라우저로 열기만 하면 됩니다.

- **공유용 공개 주소**: <https://doning1.github.io/limbus-star-archive/> (GitHub Pages, PC·스마트폰 모두 바로 열림)
- **오프라인 실행**: `index.html` 더블클릭 (아래 설명)

## 바로 열기

1. `index.html`을 더블클릭합니다. (Chrome / Edge / Firefox / Safari 최신 버전)
2. 데이터(`js/data.js`), 일러스트, 아이콘, 폰트가 모두 폴더 안에 들어 있어 `file://`에서도 그대로 동작합니다.
3. 외부로 나가는 요청은 없습니다. 유일한 외부 링크는 푸터의 출처 표기(`limbuscompany.tools`)뿐입니다.

## 수록 범위

| 등급 | 별 | 등급 코드 | 인격 수 |
| --- | --- | --- | ---: |
| 000 인격 | ★★★ | `000` | 137 |
| 00 인격 | ★★ | `00` | 51 |
| 기본 인격 | ★ | `0` | 12 |
| **합계** | | | **200** |

- **수치 기준**: 동기화 4(최대) · 레벨 65
- **수록 시점**: 2026-12-30 (시즌 8 `PUNCTUM`, 제10회 발푸르기스의 밤 인격까지)
- **출시일 범위**: 2023-02-27 ~ 2026-12-24
- **데이터 출처**: [limbuscompany.tools](https://limbuscompany.tools/kr/identities) 한국어 인격 도감 (목록 + 200종 상세 페이지)
- **수록 내용**: 인격 200종 · 스킬/수비 스킬 835개 · 패시브 528개 · 대사 4,795줄 · 키워드 7종(출혈·파열·호흡·진동·충전·화상·침잠)

## 기능

### 찾기 · 거르기
- **검색**: 인격명, 수감자, 등급, 시즌·출시 유형/부제/출시일, 소속·지역 태그, 키워드, 스킬·수비 스킬(이름·죄악·공격 유형·효과·코인 효과), 패시브(이름·종류·설명)를 한 번에 검색합니다.
  - 여러 단어를 넣으면 **모두 포함(AND)** 하는 인격만 남습니다. (예: `이상 호흡`)
  - 수감자 이름(`이상`, `파우스트` 등)은 그 수감자의 인격으로 정확히 매칭되어, 효과 설명 속 "이상(以上)" 같은 단어와 섞이지 않습니다.
  - 입력 후 110ms 디바운스, `Esc` 또는 × 버튼으로 검색어를 지웁니다.
- **등급 탭**: 전체 / ★★★ 000 / ★★ 00 / ★ 기본. 탭의 숫자는 다른 조건(검색·수감자·죄악·키워드)을 적용한 상태의 결과 수를 보여 줍니다.
- **수감자 12명 칩**: 아바타가 있는 칩으로 한 명씩 거릅니다. 좁은 화면에서는 가로로 스크롤됩니다.
- **죄악 7종 칩**: 인격이 사용하는 죄악(분노·색욕·나태·탐식·우울·오만·질투)으로 거릅니다.
- **키워드 셀렉트**: 출혈·파열·호흡·진동·충전·화상·침잠.
- **컬렉션 필터**: 전체 인격 / 수집한 인격 / 미수집 인격.
- **정렬**: 수감자 순(기본) · 이름 가나다순 · 최신 출시순 · 출시 오래된 순. 목록은 등급 섹션(000 → 00 → 기본)으로 나뉘어 있고, 정렬은 각 섹션 안에서 적용됩니다.
- **활성 필터 칩**: 적용 중인 조건이 칩으로 표시되며, 칩을 누르면 그 조건만 해제됩니다. `필터 초기화` 버튼으로 한 번에 되돌릴 수 있습니다.

### 카드 · 상세 모달
- **카드**: 일러스트, 등급 별 배지, 수집 버튼, 사용 죄악 아이콘, 인격명, 수감자, 대표 키워드 2개, 출시 연·월.
  - 키워드가 없는 인격 5종은 마지막 소속 태그를 대신 표시합니다.
- **상세 모달**: 일러스트(CG), 등급·출시 정보(예: `시즌 2 · REMINISCENCE` / `2023.06.15`), 소속 태그, 컬렉션 버튼, 능력치 밴드(체력·속도·방어 레벨·흐트러짐 구간), 내성·키워드 스트립, 4개 탭.
  - **스킬**: 스킬 1~3 + 수비 스킬(일부 인격은 수비 스킬을 2~3개 보유). 위력·코인·공격 유형·죄악·코인 효과·스킬 효과 표시. 효과가 없는 스킬은 안내 문구를 보여 줍니다.
  - **패시브**: 전투 패시브 / 서포트 패시브, 보유·공명 죄악, 발동 조건과 설명.
  - **대사**: 인격별 대사 4,795줄.
  - **정보**: 등급·수감자·출시·소속·키워드·사용 죄악, 동기화 1~4별 속도, 기본 능력치, 내성, 정신력 변동.
  - 이전/다음 인격 이동(현재 필터·정렬 목록 기준), `←` `→` 키 이동, 배경 클릭·`Esc`·× 닫기, 모달 안에서 `Tab` 포커스 순환.

### 컬렉션
- 카드나 모달의 `+` 버튼으로 인격을 담고 뺍니다. 히어로의 진행률 바와 `수집/미수집` 필터, `내 컬렉션` 점프 버튼에 바로 반영됩니다.
- 브라우저 `localStorage`(키 `limbus-star-identity-owned-v1`)에만 저장되며 서버로 전송되지 않습니다.

### 그 밖에
- **히어로 통계 타일**: 등급 타일(000/00/기본)을 누르면 해당 등급으로 필터링하고 목록으로 이동합니다.
- **랜덤 인격**: 현재 검색·필터 조건에 맞는 인격 중 하나를 무작위로 엽니다. 조건에 맞는 인격이 없으면 안내 토스트를 띄웁니다.
- **해시 링크**: `index.html#/id/<slug>` (예: `index.html#/id/effloresced-ego-spicebush-yi-sang`)로 특정 인격을 바로 열 수 있습니다. 모달을 닫으면 해시가 정리됩니다.
- **키보드**: `/` 검색 포커스 · `Esc` 검색어 지우기/모달 닫기 · `←` `→` 모달에서 이전/다음 인격 · 모달 내 `Tab` 포커스 트랩 · 건너뛰기 링크.
- **반응형**: 1280px대 데스크톱부터 420px 모바일까지 대응. `prefers-reduced-motion` 설정을 존중합니다.
- **테마**: 다크 + 골드/크림슨. 제목에는 로컬 폰트(Cinzel)를 사용합니다.

## 파일 구조

```text
기본 프로젝트/
├─ index.html               # 페이지 골격 (히어로·컨트롤·카탈로그·모달·푸터)
├─ README.md
├─ css/
│  └─ style.css             # 전체 스타일 (다크/골드 테마, 반응형, 모달)
├─ js/
│  ├─ data.js               # window.LIMBUS_DATA (meta + 인격 200종) – 자동 생성
│  └─ app.js                # 검색·필터·정렬·컬렉션·모달·라우팅·키보드 (IIFE)
├─ data/
│  └─ identities.json       # 원본 데이터 (meta + identities, 1칸 들여쓰기 JSON)
├─ assets/
│  ├─ thumbs/               # 인격 썸네일 200장 (200×308 WebP)
│  ├─ cg/                   # 인격 일러스트 200장 (1920×1080 WebP)
│  ├─ skills/               # 스킬 아이콘 835개
│  ├─ ui/                   # 죄악 7 · 수감자 12 · 공격 유형 3 · 수비 유형 3 · 코인 2 · 상태 7
│  ├─ og-cover.jpg          # 링크 미리보기용 커버 이미지 (1200×630, 카카오톡·디스코드 등)
│  └─ fonts/
│     └─ cinzel-latin.woff2 # 제목용 로컬 폰트
├─ .nojekyll                # GitHub Pages에서 Jekyll 처리 없이 그대로 서빙
└─ tools/                   # 데이터·에셋 재생성 및 검증 스크립트 (Node.js)
   ├─ fetch-cache.mjs       # limbuscompany.tools HTML 캐시 다운로드
   ├─ parse.mjs             # HTML → data/identities.json
   ├─ build-data.mjs        # 누락 에셋 다운로드 + js/data.js 생성
   ├─ check-app.mjs         # 데이터 정합성 점검
   ├─ check-assets.mjs      # 에셋 참조/누락 점검
   └─ package.json
```

- 에셋 합계: 1,271개 / 약 45.4MB (썸네일 2.5MB · CG 31.4MB · 스킬 아이콘 11.0MB · UI 0.2MB · 폰트 · OG 커버 0.1MB)
- 데이터가 참조하는 에셋은 1,270개이며, `assets/og-cover.jpg`는 링크 미리보기 전용입니다.
- `js/data.js`: 약 1.9MB, `data/identities.json`: 약 2.6MB

## 공유 · 배포 (GitHub Pages)

- 공개 주소: <https://doning1.github.io/limbus-star-archive/> — 저장소 `Doning1/limbus-star-archive`의 `main` 브랜치 루트를 그대로 서빙합니다.
- 사이트는 전부 상대 경로라서 `index.html`을 로컬에서 열든, GitHub Pages든, 다른 정적 호스팅이든 동일하게 동작합니다.
- **수정 후 반영**: 프로젝트 폴더에서 아래를 실행하면 1~2분 안에 공개 주소에 반영됩니다.

  ```powershell
  git add -A
  git commit -m "설명"
  git push
  ```

- 링크 미리보기(카카오톡·디스코드·X 등)는 `index.html`의 Open Graph 메타 태그와 `assets/og-cover.jpg`(1200×630)를 사용합니다. 미리보기 이미지를 바꾸려면 `assets/og-cover.jpg`를 같은 이름으로 교체하면 됩니다.
- 카카오톡에서 예전 미리보기가 보이면 캐시 때문일 수 있습니다. (디스코드·X는 새 링크에 바로 반영)

## 데이터 메모

- `js/data.js`는 `data/identities.json`을 `window.LIMBUS_DATA = ...` 형태로 감싼 파일입니다. `file://`에서 `fetch` 없이 동작하도록 일반 `<script>`로 불러옵니다.
- **등급 매핑**: 원본의 등급 표기 `000` → `rarity: 3`(★★★), `00` → `rarity: 2`(★★), `0` → `rarity: 0`(★ 기본). `rarityLabel`에는 원본 표기가 그대로 들어 있습니다.
- **출시일**: `releaseDate`는 200종 모두 실제 날짜(`YYYY-MM-DD`, 목록 데이터 기준)입니다. 상세 페이지가 날짜 대신 시즌 부제를 보여 주는 시즌 인격 112종은 그 부제를 `releaseCodename`(예: `REMINISCENCE`, `BON VOYAGE`, `Zàng Huā Yín`)에 따로 보관하고, 화면에는 `시즌 2 · REMINISCENCE`처럼 함께 표시합니다.
- **수감자 ID**: `sinnerId` 1~12 (이상, 파우스트, 돈키호테, 료슈, 뫼르소, 홍루, 히스클리프, 이스마엘, 로쟈, 싱클레어, 오티스, 그레고르). `meta.sinners`에 이름과 등급별 보유 수가 있습니다.
- **죄악**: `crimson` 분노 · `scarlet` 색욕 · `amber` 나태 · `shamrock` 탐식 · `azure` 우울 · `indigo` 오만 · `violet` 질투. `meta.sinColors`에 색상 코드가 있습니다.
- **키워드 없는 인격 5종**(`10201`, `10205`, `10305`, `10903`, `11206`): 카드에는 마지막 소속 태그를 폴백 칩으로, 모달에는 "해당 없음"으로 표시합니다.
- **스킬 효과 표기**: `[대괄호]`는 효과 발동 조건, `[적중시]` 등은 코인별 효과입니다. 효과 텍스트가 비어 있는 스킬 37개(대부분 수비 스킬)는 효과 블록 없이 위력·코인 정보만 표시합니다.
- **`coinTypes` vs `coins`**: `coins`는 코인 수, `coinTypes`는 사용된 코인 종류(예: `gold_0` 하나)입니다. 값이 다른 것이 정상입니다.

### 주요 스키마 (`identities[]`)

| 필드 | 설명 |
| --- | --- |
| `id` / `slug` | 문자열 ID(예: `"10103"`) / 해시용 슬러그(예: `"blade-lineage-salsu-yi-sang"`) |
| `title`, `sinner`, `sinnerId`, `rarity`, `rarityLabel` | 인격명, 수감자명, 수감자 ID, 등급(0/2/3), 등급 표기 |
| `releaseType`, `releaseDate`, `releaseCodename` | 출시 유형(통상·시즌 N·발푸르기스의 밤), 출시일(YYYY-MM-DD), 시즌 부제(없으면 빈 문자열) |
| `tags[]`, `keywords[]` | 소속·지역 태그 / 상태 키워드(`{key,label,color,icon}`) |
| `skillSins[]` | 사용 죄악 키 3개 |
| `hp`, `speed{tiers{u1..u4}}`, `defense`, `stagger`, `resistances[]`, `sanity[]` | 능력치·내성·정신력 |
| `skills[]` (3) / `defenses[]` (1~3) | `slot`, `name`, `icon`, `sinKey`, `typeKey`, `coins`, `coinTypes[]`, `stats[]`, `effects[]`, `coinEffects[]` |
| `passives[]` | `kind`(전투/서포트), `name`, `sins[]`, `trigger`, `desc` |
| `voice[]` | `{label, text}` |
| `image{thumb,cg}` | 프로젝트 루트 기준 상대 경로 |

## 재생성 · 검증 (`tools/`)

데이터와 에셋은 `tools/`의 스크립트로 다시 만들 수 있습니다. (Node.js 20 이상, `fetch` 내장)

```powershell
cd tools
npm install                    # cheerio 설치 (파싱용)
node fetch-cache.mjs           # 인터넷 필요: limbuscompany.tools HTML 201개를 tools/cache/에 저장
node parse.mjs                 # HTML 파싱 → data/identities.json
node build-data.mjs            # 누락된 이미지/아이콘만 내려받고 js/data.js 생성
node check-app.mjs             # 데이터 정합성 점검 (등급·수치·에셋 참조 등)
node check-assets.mjs          # 에셋 참조 1,270개 누락 0 확인
```

- `tools/cache/`(약 77MB)와 `tools/node_modules/`는 저장소에 포함되지 않으며, 스크립트를 처음 실행할 때 만들어집니다.
- `fetch-cache.mjs`는 이미 캐시가 있으면 다시 내려받지 않습니다. `build-data.mjs`는 이미 있는 에셋은 건너뜁니다.
- `parse.mjs`는 목록 페이지에 내장된 JSON에서 200종의 실제 출시일을 함께 읽어 `releaseDate`(YYYY-MM-DD)와 `releaseCodename`을 채웁니다.
- 데이터를 새로 고칠 때는 `fetch-cache.mjs` 실행 전에 `tools/cache/`를 지우면 최신 목록을 다시 받습니다. (인격 수가 바뀌면 히어로의 정적 숫자는 `js/app.js`의 `buildControls()`가 `meta` 기준으로 다시 채웁니다.)

## 고지

- 본 페이지는 팬이 만든 **비공식** 인격 도감입니다. *림버스 컴퍼니*와 수감자·인격 일러스트, 스킬 아이콘, 폰트 등 모든 권리는 **Project Moon** 및 각 권리자에게 있습니다.
- 데이터는 [limbuscompany.tools](https://limbuscompany.tools/kr/identities) 한국어 인격 도감을 바탕으로 정리했습니다. 원본 사이트의 사정에 따라 게임 내 수치와 차이가 있을 수 있습니다.
- `내 컬렉션`은 이 브라우저의 `localStorage`에만 저장됩니다.

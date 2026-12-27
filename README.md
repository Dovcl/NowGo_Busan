<img src="docs/images/home.webp" alt="NowGo Busan 홈 화면. 해운대 사진 위에 '지금, 부산 어디로 갈까?'라는 제목과 검색창이 있다" width="100%" />

# 지금갈래? 부산 · NowGo Busan

**지금 이 순간, 부산 어디로 가면 좋을까?**<br />
날씨, 대기질, 바다 상태를 모아 관광지마다 지금 가도 괜찮은지 점수로 알려 주는 웹앱(PWA)입니다.

### [서비스 바로가기 → nowgo-busan.onrender.com](https://nowgo-busan.onrender.com/)

<!-- TODO: 시연 영상 [시연 영상](URL) -->

2026 관광데이터 활용 공모전 · 웹·앱 개발 부문 출품작

![React 19](https://img.shields.io/badge/React_19-0B6FB8?style=flat-square&logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-0B6FB8?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-0B6FB8?style=flat-square&logo=tailwindcss&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0B6FB8?style=flat-square&logo=fastapi&logoColor=white)
![PostgreSQL + PostGIS](https://img.shields.io/badge/PostgreSQL_+_PostGIS-0B6FB8?style=flat-square&logo=postgresql&logoColor=white)
![Render](https://img.shields.io/badge/Render-0B6FB8?style=flat-square&logo=render&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-0B6FB8?style=flat-square&logo=pwa&logoColor=white)

[화면과 기능](#화면과-기능) · [점수 계산](#nowgo-score-계산-방법) · [활용 데이터](#활용-데이터-공식-openapi) · [아키텍처](#아키텍처) · [실행 방법](#실행-방법)

---

## 소개

비 오는 해운대, 미세먼지 낀 산책로, 이안류 경보가 뜬 해변. 관광지 정보는 많지만 **지금 가도 괜찮은지**는 알기 어렵습니다.

NowGo Busan은 공공 OpenAPI의 실시간 **대기·기온·강수·자외선·해양 지수**를 관광지 좌표에 붙여 **NowGo Score(0~100)** 와 **신호등(좋음·주의·위험)** 으로 보여 줍니다. 도로 소통 데이터로 **주변 혼잡도**도 알려 줍니다.

## 화면과 기능

### 지금 가기 좋은 곳 찾기

지금 점수가 높은 관광지 10곳을 홈에서 바로 보고, 전체 순위와 검색으로 더 찾아볼 수 있습니다.

<table>
  <tr>
    <td colspan="2"><img src="docs/images/top10.webp" alt="홈의 지금 가기 좋은 부산 관광지 TOP 10" width="100%" /></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/images/ranking.webp" alt="야외 관광지 NowGo Score 순위" width="100%" /><br />NowGo Score 순위</td>
    <td width="50%" align="center"><img src="docs/images/search.webp" alt="해운대 검색 결과" width="100%" /><br />검색 결과</td>
  </tr>
</table>

### 왜 이 점수인지 확인하기

관광지마다 점수와 함께 그 이유, 방문할 때 주의할 점을 알려 줍니다. 해변은 해수욕·서핑·바다여행을 따로 평가하고 이안류도 반영합니다.

<table>
  <tr>
    <td><img src="docs/images/detail.webp" alt="부산광안대교 상세 화면의 점수와 이유" width="100%" /></td>
  </tr>
</table>

### 지도에서 보고 목록에 담기

카카오맵에 관광지를 유형별로 표시하고, 몰려 있는 곳은 하나로 묶어 보여 줍니다. 카카오·구글로 로그인하면 관광지를 목록에 저장하고 지도에서 경로로 볼 수 있습니다.

<table>
  <tr>
    <td colspan="2"><img src="docs/images/map.webp" alt="관광지 유형별 지도" width="100%" /></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/images/save-list.webp" alt="저장 목록에 담는 창" width="100%" /><br />저장 목록에 담기</td>
    <td width="50%" align="center"><img src="docs/images/list-route.webp" alt="저장 목록의 지도 경로" width="100%" /><br />저장 목록을 지도 경로로 보기</td>
  </tr>
</table>

### 축제와 행사

TourAPI·KOPIS·부산문화포털 다봄의 행사를 합치고 중복을 걸러 보여 줍니다. 마음에 드는 행사는 내 캘린더에 담을 수 있습니다.

<table>
  <tr>
    <td colspan="2"><img src="docs/images/events.webp" alt="축제와 행사 목록" width="100%" /></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/images/event-detail.webp" alt="해운대 빛축제 상세" width="100%" /><br />행사 상세</td>
    <td width="50%" align="center"><img src="docs/images/calendar.webp" alt="담은 행사를 모아 보는 캘린더" width="100%" /><br />내 행사 캘린더</td>
  </tr>
</table>

### 부산 붐빔

관광지 주변 도로의 통행속도를 같은 요일·시간대의 평소 속도와 비교해, 지금 얼마나 붐비는지 보여 줍니다.

<table>
  <tr>
    <td><img src="docs/images/bumbim.webp" alt="부산 붐빔 화면의 주변 혼잡도와 속도 그래프" width="100%" /></td>
  </tr>
</table>

> **주변 혼잡도 안내**: 도로 소통 데이터를 매시간 수집해 요일·시간대별 평소 속도(baseline)를 쌓는 중입니다. 3주 이상 누적되면 정식 표시하고, 그 전에는 구·군 단위 평소 방문 패턴 기반 참고값으로 보완합니다.

### 휴대폰에서도 그대로

<img src="docs/images/mobile.webp" alt="휴대폰에서 본 홈, 관광지 상세, 지도, 축제·행사 화면" width="100%" />

### 그 밖의 기능

- **기상특보 알림**: 새 특보는 팝업 하나로 알리고, 나머지는 알림벨에 모아 둡니다.
- **다국어**: 한국어, English, 中文
- **관리자**: 데이터 수집 현황 점검, 행사 중복 검토, 사용자 관리
- **위치정보 최소화**: 사용자 GPS 좌표를 서버로 보내지 않습니다. 지도의 "내 위치" 버튼도 기기 안에서만 동작합니다.

## NowGo Score 계산 방법

야외 관광지를 대상으로, 관광지 좌표에서 가장 가까운 관측 데이터를 골라 항목별 점수(0~100)를 냅니다.

| 분류 | 반영 항목 | 가중치 |
|---|---|---|
| 도심·일반 | 대기 · 기온 · 강수 · 자외선 | 각 0.25 |
| 해변 | 위 4개 + 해양 활동(해수욕 / 서핑 / 바다여행) | 각 0.20, 활동별로 점수 산출 |

- **위험 상한**: 위험 요소가 하나라도 있으면 초록이 될 수 없고, 심한 위험(이안류 위험·폭염·호우 등)은 빨강으로 고정
- **신호등**: 80점 이상 좋음(초록) · 40~79점 주의(노랑) · 40점 미만 위험(빨강)
- **결측 처리**: 필요한 항목이 빠지면 점수를 내지 않음 (자외선만 결측이면 나머지로 재정규화)
- 혼잡도는 점수에 섞지 않고 **주변 혼잡도로 별도 표시**

## 활용 데이터 (공식 OpenAPI)

| 제공기관 | 데이터 | 용도 |
|---|---|---|
| 한국관광공사 | TourAPI 국문·영문·중문 관광정보, 축제·행사 | 관광지·상세·다국어·행사 |
| 한국관광공사 | 관광빅데이터 지역별 방문자수 | 구·군 혼잡 baseline |
| 한국환경공단 | 에어코리아 대기오염정보·측정소정보 | 대기 점수 |
| 기상청 | 단기예보, 생활기상지수(UV), 지상관측 격자, 기상특보 | 기온·강수·자외선·알림 |
| 국립해양조사원 | 이안류, 해수욕지수, 서핑지수, 바다여행지수 | 해양 활동 점수 |
| 부산광역시 | 링크(도로) 소통정보 | 주변 혼잡도 |
| KOPIS · 부산문화포털 다봄 | 공연·전시 정보 | 행사 |
| 한국천문연구원 | 특일(공휴일) 정보 | 혼잡 baseline 보정 |
| 카카오 | 카카오맵, 카카오 로그인 | 지도·로그인 |

## 아키텍처

```mermaid
flowchart LR
    A[공공 OpenAPI] -->|주기 수집 ETL| B[(PostgreSQL + PostGIS<br/>환경·점수 캐시)]
    B -->|좌표 기준 최근접 매칭| C[FastAPI]
    C -->|REST /api| D[React PWA]
    D --> E[카카오맵]
```

- **ETL**: Render Cron이 1시간 주기로 환경 데이터를 수집하고, 마지막 단계에서 NowGo Score를 미리 계산해 캐시에 저장
- **API**: 요청 시 외부 API를 부르지 않고 캐시만 읽음 (호출 한도·응답 속도 대응)
- **공간 쿼리**: 관광지 좌표 ↔ 측정소·관측점 매칭은 PostGIS로 처리

## 기술 스택

| 영역 | 사용 기술 |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS, React Router, i18next, 카카오맵 JS SDK, PWA |
| Backend | Python 3.11, FastAPI, SQLAlchemy 2, Alembic, GeoAlchemy2 |
| Database | PostgreSQL + PostGIS |
| Infra | Render (Web Service + Cron Job) |

## 디렉터리 구조

```
NowGo_Busan/
├── frontend/          # React + Vite PWA
│   └── src/           # pages · components · services · locales(ko/en/zh)
├── backend/
│   ├── routers/       # API 엔드포인트
│   ├── services/      # 환경 점수·NowGo Score·혼잡도 계산
│   ├── db/            # 모델 · PostGIS 공간 쿼리
│   └── etl/           # 공공 API 수집 배치
└── render.yaml        # 배포 설정
```

## 실행 방법

```bash
# Backend  (Python 3.11 · PostGIS DB 필요: backend/docker-compose.yml)
cd backend
python3.11 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env            # API 키·DB 정보 입력
uvicorn main:app --reload --port 8080

# 데이터 수집 + 점수 계산
python -m etl.fetch_environment_batch
python -m etl.compute_nowgo_scores

# Frontend
cd frontend
cp .env.example .env            # VITE_KAKAO_JS_API_KEY 등
npm install && npm run dev
```

> API 키는 `.env`에만 두며 커밋하지 않습니다. 프론트에는 카카오 JS 키만 두고, 도메인 제한을 겁니다.

## 데이터 고지

사용하는 공공·민간 API는 각 제공 기관의 이용약관과 호출 한도를 따르며, 개인을 식별할 수 없는 집계 데이터만 사용합니다.
출처: ⓒ한국관광공사

<!-- TODO: 팀 소개 (이름 · 역할 · GitHub) -->

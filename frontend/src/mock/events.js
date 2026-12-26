// 축제·행사 카테고리 색상 정의 + 공지 배너 mock. 실제 행사 목록은 harness/DECISIONS.md
// Phase 0~3에서 백엔드 event_raw -> events 파이프라인이 완성돼 services/eventsService.js가
// 항상 실제 /api/events를 호출한다 — 그래서 이 파일엔 행사 mock 데이터 자체는 없다.

// 분류색은 tailwind.config.js의 event-* 값 — 빨강은 NowGo Score "위험"으로 의미가
// 고정돼 있어 쓰지 않는다. 라벨은 t(`eventCategory.${key}`, {ns: "recommend"})로 조회한다.
export const EVENT_CATEGORIES = {
  festival: { dot: "bg-event-festival" },
  performance: { dot: "bg-event-performance" },
  exhibition: { dot: "bg-event-exhibition" },
  sports: { dot: "bg-event-sports" },
  market: { dot: "bg-event-market" },
  // 사용자가 캘린더에서 직접 만든 개인 일정용 — 공식 행사와 구분되게 중립 톤.
  personal: { dot: "bg-on-surface-variant" },
}

// 리스트 화면 상단 공지 배너용 — 실제 소스 연결 전까지는 빈 배열 유지(날짜 있는 mock을
// 그대로 두면 지난 날짜가 실제 사용자에게 그대로 노출됨).
export const announcements = []

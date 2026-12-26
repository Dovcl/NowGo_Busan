// "축제·행사" 탭 — 부산 축제/공연/전시/스포츠/마켓 정보를 모아 보여주고,
// 캘린더 팝업에서 담거나(가고싶어요) 직접 개인 일정을 만들 수 있다.
import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import Photo from "../components/Photo"
import EventCalendarModal from "../components/EventCalendarModal"
import EventDetailModal from "../components/EventDetailModal"
import { useAuth } from "../context/AuthContext"
import { useMyEvents } from "../hooks/useMyEvents"
import { eventStatus, formatDateRange } from "../lib/events"
import { EVENT_CATEGORIES } from "../mock/events"
import { fetchDedupCandidates } from "../services/adminService"
import { fetchAnnouncements, fetchEvents } from "../services/eventsService"

const CATEGORY_ORDER = ["festival", "performance", "exhibition", "sports", "market"]

// "전체 행사" 목록 전용 상태 필터 — 카테고리 필터(위쪽 탭)와는 별개 축.
// 연도 버튼은 하드코딩하지 않고 실제 행사 데이터(startDate)에 있는 연도로만 만든다.
const STATUS_FILTERS = ["all", "upcoming", "ended"]

function matchesStatusFilter(event, filter) {
  if (filter === "all") return true
  if (filter === "upcoming") return eventStatus(event).state !== "ended"
  if (filter === "ended") return eventStatus(event).state === "ended"
  return event.startDate?.slice(0, 4) === filter // 연도 필터
}

// "놓치면 아쉬운 행사" 기준 — 백엔드(TourAPI/KOPIS)엔 인기도·중요도 신호가 없어서,
// 큐레이션된 축제 카테고리(TourAPI searchFestival2 — 시가 인정한 축제만 들어옴, KOPIS의
// 일반 티켓 공연 전체는 제외) 중 가장 임박한 것부터 최대 3개를 뽑는다.
const NOTEWORTHY_LIMIT = 3

function pickNoteworthy(events) {
  return events
    .filter((e) => e.category === "festival" && eventStatus(e).state !== "ended")
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .slice(0, NOTEWORTHY_LIMIT)
}

// 검색용 정규화 — 행사명 공백 위치가 소스마다 제각각이라("부산국제록페스티벌"처럼
// 붙여쓰기도 흔함) 완전 문자열 일치 대신 양쪽 다 공백을 지우고 비교한다.
function normalizeForSearch(text) {
  return text.toLowerCase().replace(/\s+/g, "")
}

export default function Recommend() {
  const { t } = useTranslation("recommend")
  const { user } = useAuth()
  const navigate = useNavigate()
  const [events, setEvents] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [category, setCategory] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [search, setSearch] = useState("")
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [calendarInitialDate, setCalendarInitialDate] = useState(null)
  const [detailEventId, setDetailEventId] = useState(null)
  const [pendingReviewCount, setPendingReviewCount] = useState(0)

  const { savedIds, toggleSaved, customEvents, addCustomEvent, removeCustomEvent, excludedDates, toggleExcludedDate } = useMyEvents()

  useEffect(() => {
    fetchEvents().then(setEvents)
    fetchAnnouncements().then(setAnnouncements)
  }, [])

  // 관리자일 때만 검토 대기 배지를 보여준다 — 버튼을 숨기는 건 UX일 뿐이고, 실제
  // 접근 차단은 백엔드(require_admin)가 함.
  useEffect(() => {
    if (user?.role === "admin") fetchDedupCandidates().then((list) => setPendingReviewCount(list.length))
  }, [user])

  const categoryFiltered = category === "all" ? events : events.filter((e) => e.category === category)
  // 공백 위치가 제각각인 행사명이 많아서("부산국제록페스티벌" vs 사용자가 "록 페스티벌"로
  // 검색) 완전 문자열 일치 대신 양쪽 다 공백을 지우고 비교한다.
  const query = normalizeForSearch(search)
  const searched = query
    ? categoryFiltered.filter((e) => normalizeForSearch(e.title).includes(query) || normalizeForSearch(e.location).includes(query))
    : categoryFiltered
  const filtered = statusFilter === "all" ? searched : searched.filter((e) => matchesStatusFilter(e, statusFilter))
  const noteworthy = pickNoteworthy(events)

  // 연도 버튼 목록 — 실제 행사 startDate에 있는 연도 중 올해·작년만, 최신순으로.
  // (전체 기간을 다 열면 KOPIS 데이터 오류로 시작일이 몇 년씩 어긋난 이상치까지 탭으로 뜬다)
  const yearOptions = useMemo(() => {
    const thisYear = new Date().getFullYear()
    const years = new Set(
      events.map((e) => Number(e.startDate?.slice(0, 4))).filter((y) => y >= thisYear - 1 && y <= thisYear)
    )
    return [...years].sort((a, b) => b - a).map(String)
  }, [events])

  // 캘린더는 이제 담은 행사만 보여주니까(EventCalendarModal 참고), "캘린더에서 보기"로
  // 어떤 행사의 날짜를 열 땐 그 행사가 아직 안 담겨있으면 같이 담아준다 — 안 그러면
  // 빈 날짜만 뜨는 이상한 경험이 됨.
  function openCalendar(iso, eventId) {
    if (eventId && !savedIds.includes(eventId)) toggleSaved(eventId)
    setCalendarInitialDate(iso ?? null)
    setCalendarOpen(true)
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="page">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-5 mb-7">
          <div>
            <h1 className="page-title">
              {t("pageTitle")}
            </h1>
            <p className="mt-1.5 text-on-surface-variant">{t("pageSubtitle")}</p>
          </div>
          <button
            type="button"
            onClick={() => openCalendar(null)}
            className="btn btn-primary shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">calendar_month</span>
            {t("calendarButton")}
          </button>
        </div>

        <div className="flex overflow-x-auto hide-scrollbar -ml-3.5 mb-7">
          <FilterChip active={category === "all"} onClick={() => setCategory("all")}>
            {t("categoryAll")}
          </FilterChip>
          {CATEGORY_ORDER.map((key) => (
            <FilterChip key={key} active={category === key} onClick={() => setCategory(key)} dotClass={EVENT_CATEGORIES[key].dot}>
              {t(`eventCategory.${key}`)}
            </FilterChip>
          ))}
        </div>

        {noteworthy.length > 0 && (
          <section className="mb-12">
            <h2 className="section-title mb-5">{t("noteworthyTitle")}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-2 gap-y-7">
              {noteworthy.map((ev) => (
                <NoteworthyCard
                  key={ev.id}
                  event={ev}
                  onOpenCalendar={() => openCalendar(ev.startDate, ev.id)}
                  onOpenDetail={() => setDetailEventId(ev.id)}
                />
              ))}
            </div>
          </section>
        )}

        {announcements.map((a) => (
          <div
            key={a.id}
            className="mb-9 bg-surface-container-low px-6 py-[18px] flex items-center justify-between gap-4 cursor-pointer"
            onClick={() => setCategory("all")}
          >
            <div className="flex items-center gap-4 min-w-0">
              <div className="flex flex-col min-w-0">
                <h4 className="font-bold truncate">{a.title}</h4>
                <p className="text-sm text-on-surface-variant truncate">{a.body}</p>
              </div>
            </div>
            <span className="material-symbols-outlined text-on-surface-variant hidden md:block shrink-0">chevron_right</span>
          </div>
        ))}

        <section>
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5 mb-3.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h2 className="section-title">{t("allEventsTitle")}</h2>
              <span className="text-sm text-on-surface-variant">{t("resultUnit", { count: filtered.length })}</span>
              {user?.role === "admin" && pendingReviewCount > 0 && (
                <button
                  type="button"
                  onClick={() => navigate("/admin/events/review")}
                  className="link"
                >
                  {t("pendingReview", { count: pendingReviewCount })}
                </button>
              )}
            </div>
            <div className="relative lg:w-[320px] shrink-0">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">
                search
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("searchPlaceholder")}
                className="field pl-10 pr-10"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex overflow-x-auto hide-scrollbar -ml-3.5 mb-7">
            {STATUS_FILTERS.map((key) => (
              <FilterChip key={key} active={statusFilter === key} onClick={() => setStatusFilter(key)}>
                {t(`statusFilter.${key}`)}
              </FilterChip>
            ))}
            {yearOptions.map((year) => (
              <FilterChip key={year} active={statusFilter === year} onClick={() => setStatusFilter(year)}>
                {year}
              </FilterChip>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-12 text-center">
              <span className="material-symbols-outlined text-3xl text-on-surface-variant">search_off</span>
              <p className="text-on-surface-variant">
                {query ? t("noResultsForQuery", { q: search.trim() }) : t("noResults")}
              </p>
            </div>
          ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-14">
            {filtered.map((ev) => (
              <EventRow
                key={ev.id}
                event={ev}
                saved={savedIds.includes(ev.id)}
                onToggleSaved={() => toggleSaved(ev.id)}
                onOpenDetail={() => setDetailEventId(ev.id)}
              />
            ))}
          </div>
          )}
        </section>
      </div>

      {calendarOpen && (
        <EventCalendarModal
          onClose={() => setCalendarOpen(false)}
          events={events}
          savedIds={savedIds}
          onToggleSaved={toggleSaved}
          customEvents={customEvents}
          onAddCustomEvent={addCustomEvent}
          onRemoveCustomEvent={removeCustomEvent}
          initialDate={calendarInitialDate}
          excludedDates={excludedDates}
          onToggleExcludedDate={toggleExcludedDate}
        />
      )}

      {detailEventId && (
        <EventDetailModal
          eventId={detailEventId}
          onClose={() => setDetailEventId(null)}
          saved={savedIds.includes(detailEventId)}
          onToggleSaved={() => toggleSaved(detailEventId)}
          onOpenCalendar={openCalendar}
        />
      )}
    </div>
  )
}

function FilterChip({ active, onClick, dotClass, children }) {
  return (
    <button type="button" onClick={onClick} className={`tab ${active ? "tab-on" : ""}`}>
      {dotClass && <span className={`w-2.5 h-2.5 rounded-full ${dotClass}`} />}
      {children}
    </button>
  )
}

// 행사 분류 이름 — 달력과 같은 분류색 점을 붙인다
function CategoryLabel({ category }) {
  const { t } = useTranslation("recommend")
  return (
    <span className="flex items-center gap-1.5 text-sm text-on-surface-variant">
      <span className={`w-2.5 h-2.5 rounded-full ${EVENT_CATEGORIES[category].dot}`} />
      {t(`eventCategory.${category}`)}
    </span>
  )
}

function EventStatus({ event }) {
  const { t } = useTranslation("recommend")
  const status = eventStatus(event)
  return (
    <span className={`text-sm font-bold whitespace-nowrap ${status.state === "ended" ? "text-on-surface-variant" : "text-primary"}`}>
      {t(`eventStatus.${status.stateKey}`, { days: status.days })}
    </span>
  )
}

function NoteworthyCard({ event, onOpenCalendar, onOpenDetail }) {
  const { t, i18n } = useTranslation("recommend")
  return (
    <button type="button" onClick={onOpenDetail} className="group text-left flex flex-col min-w-0">
      <Photo src={event.image} alt={event.title} className="w-full h-[220px] lg:h-[260px]" />
      <span className="w-full flex justify-between items-center gap-3 mt-3">
        <CategoryLabel category={event.category} />
        <EventStatus event={event} />
      </span>
      <span className="mt-1 font-heading text-[23px] leading-8 group-hover:text-primary transition-colors">{event.title}</span>
      <span className="text-sm text-on-surface-variant">{formatDateRange(event.startDate, event.endDate, i18n.language)}</span>
      <span className="text-sm text-on-surface-variant">{event.location}</span>
      <span
        onClick={(e) => {
          e.stopPropagation()
          onOpenCalendar()
        }}
        className="link mt-auto pt-2.5"
      >
        <span className="material-symbols-outlined text-[18px]">calendar_month</span>
        {t("viewInCalendar")}
      </span>
    </button>
  )
}

function EventRow({ event, saved, onToggleSaved, onOpenDetail }) {
  return (
    // 안에 "가고싶어요" 버튼이 따로 있어서 <button> 안에 <button>을 못 넣음(무효 HTML) —
    // div + role="button"으로 클릭·키보드 둘 다 카드 열기가 되게 한다.
    <div
      role="button"
      tabIndex={0}
      onClick={onOpenDetail}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onOpenDetail()}
      className="group flex items-center gap-3 lg:gap-4 py-3.5 border-b border-line cursor-pointer"
    >
      <Photo src={event.image} alt={event.title} className="w-[92px] h-[68px] lg:w-[132px] lg:h-[88px] shrink-0" />
      <div className="flex-1 min-w-0">
        <CategoryLabel category={event.category} />
        <h4 className="font-bold leading-snug line-clamp-2 group-hover:text-primary transition-colors">{event.title}</h4>
        <p className="text-sm text-on-surface-variant truncate">{event.location}</p>
      </div>
      <div className="flex flex-col lg:flex-row items-end lg:items-center gap-2 lg:gap-3 shrink-0">
        <EventStatus event={event} />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onToggleSaved()
          }}
          className={`w-10 h-10 border flex items-center justify-center transition-colors ${
            saved ? "bg-primary border-primary text-on-primary" : "border-outline-variant hover:border-primary hover:text-primary"
          }`}
        >
          <span className="material-symbols-outlined text-[20px]">{saved ? "check" : "add"}</span>
        </button>
      </div>
    </div>
  )
}

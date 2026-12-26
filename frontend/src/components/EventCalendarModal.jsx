// "캘린더" 버튼으로 여는 팝업. 월 그리드에서 날짜를 탭하면 그날 일정을 보여주고,
// 날짜 칸을 꾹 눌렀다가 옆으로 끌면(long-press + drag) 여러 날짜를 한 번에 잡아
// 개인 일정(예: 2/4~2/7 여행)을 만들 수 있다.
import { useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import {
  eventCoversDate,
  formatDateLabel,
  formatDateRange,
  formatMonthLabel,
  getMonthGrid,
  isCustomEventId,
  isSameDay,
  normalizeRange,
  parseISODate,
  toISODate,
  weekdayShortLabels,
} from "../lib/events"
import { EVENT_CATEGORIES } from "../mock/events"

const LONG_PRESS_MS = 260

// 부모가 `{calendarOpen && <EventCalendarModal ... />}`로 마운트/언마운트를 제어한다.
// 그래서 열 때마다 새 인스턴스가 생기고, 드래그 상태·선택 날짜가 자연히 초기화된다
// (닫힐 때 상태를 되돌리는 별도 effect가 필요 없음).
export default function EventCalendarModal({
  onClose,
  events,
  savedIds,
  onToggleSaved,
  customEvents,
  onAddCustomEvent,
  onRemoveCustomEvent,
  initialDate,
  excludedDates,
  onToggleExcludedDate,
}) {
  const { t, i18n } = useTranslation("recommend")
  const today = useMemo(() => new Date(), [])
  const [cursor, setCursor] = useState(() => (initialDate ? parseISODate(initialDate) : today))
  const [selectedIso, setSelectedIso] = useState(() => initialDate ?? toISODate(today))
  const [dragRange, setDragRange] = useState(null)
  const [isDragging, setIsDragging] = useState(false)
  const [draft, setDraft] = useState(null)
  const pressTimerRef = useRef(null)
  const dragAnchorRef = useRef(null)

  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const grid = getMonthGrid(year, month)
  // 부산 전체 행사(200건 넘음)를 다 띄우면 캘린더가 못 쓸 정도로 빽빽해져서, 기본은
  // 빈 캘린더로 두고 "가고싶어요"로 담은 것 + 직접 만든 개인 일정만 보여준다.
  // 안 담은 행사를 발견/탐색하는 건 리스트 화면(카테고리 필터·상세 모달) 몫으로 남긴다.
  const allEvents = [...events.filter((ev) => savedIds.includes(ev.id)), ...customEvents]
  // 다일 행사(예: 3일짜리 축제)를 담아도 실제로는 하루만 갈 수 있어서, 날짜별로 뺄 수
  // 있게 한다. 월 그리드(색 막대)는 뺀 날짜를 안 보여주고, 날짜를 직접 눌렀을 때 뜨는
  // 상세 패널은 뺀 날짜여도 그 행사를 계속 보여줘서(흐리게 표시) 되돌릴 수 있게 한다 —
  // 안 그러면 뺀 날짜는 다시 찾을 방법이 없어짐.
  const isExcluded = (ev, iso) => (excludedDates[ev.id] ?? []).includes(iso)
  const eventsOnIso = (iso) => allEvents.filter((ev) => eventCoversDate(ev, iso))
  const eventsOnIsoForGrid = (iso) => eventsOnIso(iso).filter((ev) => !isExcluded(ev, iso))

  function goMonth(delta) {
    setCursor(new Date(year, month + delta, 1))
  }
  function goToday() {
    setCursor(new Date(today.getFullYear(), today.getMonth(), 1))
    setSelectedIso(toISODate(today))
  }

  function isoFromPoint(x, y) {
    return document.elementFromPoint(x, y)?.closest("[data-iso]")?.dataset.iso ?? null
  }

  function handleCellPointerDown(iso) {
    dragAnchorRef.current = iso
    clearTimeout(pressTimerRef.current)
    pressTimerRef.current = setTimeout(() => {
      setIsDragging(true)
      setDragRange({ startDate: iso, endDate: iso })
      navigator.vibrate?.(10)
    }, LONG_PRESS_MS)
  }

  function handleGridPointerMove(e) {
    if (!isDragging) return
    const iso = isoFromPoint(e.clientX, e.clientY)
    if (iso) setDragRange(normalizeRange(dragAnchorRef.current, iso))
  }

  function handleGridPointerUp() {
    clearTimeout(pressTimerRef.current)
    if (isDragging) {
      setIsDragging(false)
      setDraft({ title: "", category: "personal" })
    } else if (dragAnchorRef.current) {
      setSelectedIso(dragAnchorRef.current)
    }
    dragAnchorRef.current = null
  }

  function cancelDraft() {
    setDragRange(null)
    setDraft(null)
  }

  function saveDraft() {
    if (!draft?.title.trim() || !dragRange) return
    onAddCustomEvent({
      id: `custom-${Date.now()}`,
      title: draft.title.trim(),
      category: draft.category,
      startDate: dragRange.startDate,
      endDate: dragRange.endDate,
    })
    setSelectedIso(dragRange.startDate)
    setDragRange(null)
    setDraft(null)
  }

  const selectedDate = parseISODate(selectedIso)
  const selectedEvents = eventsOnIso(selectedIso)

  return (
    <div className="modal">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-surface w-full md:max-w-[980px] flex flex-col max-h-[92vh] md:max-h-[88vh] overflow-hidden">
        <div className="flex items-center justify-between pl-3 pr-3 md:px-7 pt-3 md:pt-6 pb-1 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => goMonth(-1)}
              className="btn-icon"
            >
              <span className="material-symbols-outlined text-2xl">chevron_left</span>
            </button>
            <h3 className="section-title min-w-[112px] md:min-w-[140px] text-center">
              {formatMonthLabel(year, month, i18n.language)}
            </h3>
            <button
              type="button"
              onClick={() => goMonth(1)}
              className="btn-icon"
            >
              <span className="material-symbols-outlined text-2xl">chevron_right</span>
            </button>
            <button
              type="button"
              onClick={goToday}
              className="btn btn-sm ml-2"
            >
              {t("today")}
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-icon"
          >
            <span className="material-symbols-outlined text-2xl">close</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 md:px-9 pt-1 pb-3 text-[13px] md:text-sm shrink-0">
          {Object.entries(EVENT_CATEGORIES).map(([key, cat]) => (
            <div key={key} className="flex items-center gap-1.5 shrink-0">
              <span className={`w-2.5 h-2.5 rounded-full ${cat.dot}`} />
              <span>{t(`eventCategory.${key}`)}</span>
            </div>
          ))}
          <span className="ml-auto hidden md:block text-on-surface-variant">
            {t("dragHint")}
          </span>
        </div>

        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-y-auto md:overflow-hidden">
          <div className="md:w-[66%] shrink-0 flex flex-col md:overflow-y-auto">
            <div className="grid grid-cols-7 px-3 md:pl-7 md:pr-6 shrink-0">
              {weekdayShortLabels(i18n.language).map((w) => (
                <div key={w} className="text-center md:text-left md:pl-3 text-sm font-bold text-on-surface-variant py-1.5">
                  {w}
                </div>
              ))}
            </div>
            <div
              className="grid grid-cols-7 px-3 md:pl-7 md:pr-6 pb-3 md:pb-7 select-none touch-none"
              onPointerMove={handleGridPointerMove}
              onPointerUp={handleGridPointerUp}
              onPointerCancel={handleGridPointerUp}
            >
              {grid.map(({ date, iso, inMonth }) => {
                const dayEvents = eventsOnIsoForGrid(iso)
                const isToday = isSameDay(date, today)
                const isSelected = iso === selectedIso
                const inDrag = dragRange && iso >= dragRange.startDate && iso <= dragRange.endDate
                return (
                  <div
                    key={iso}
                    data-iso={iso}
                    onPointerDown={() => handleCellPointerDown(iso)}
                    className={`min-h-[52px] md:min-h-[78px] min-w-0 border-t border-line p-1 md:p-1.5 flex flex-col gap-1 cursor-pointer transition-colors
                      ${inMonth ? "" : "opacity-40"}
                      ${inDrag || isSelected ? "bg-surface-container-low" : "hover:bg-surface-container-low"}`}
                  >
                    <span
                      className={`w-6 h-6 md:w-7 md:h-7 flex items-center justify-center text-sm mx-auto md:mx-0 shrink-0
                        ${isSelected ? "bg-primary text-on-primary font-bold" : isToday ? "border border-primary text-primary font-bold" : ""}`}
                    >
                      {date.getDate()}
                    </span>
                    <div className="flex flex-col gap-0.5">
                      {dayEvents.slice(0, 2).map((ev) => {
                        const cat = EVENT_CATEGORIES[ev.category]
                        return (
                          <span
                            key={ev.id}
                            className={`text-[9px] md:text-xs leading-[13px] md:leading-[18px] px-1 truncate font-bold text-white ${cat.dot} ${
                              isCustomEventId(ev.id) ? "border border-dashed border-white/70" : ""
                            }`}
                          >
                            {ev.title}
                          </span>
                        )
                      })}
                      {dayEvents.length > 2 && (
                        <span className="text-[10px] md:text-xs text-on-surface-variant text-center md:text-left">+{dayEvents.length - 2}</span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="md:flex-1 md:min-h-0 md:overflow-y-auto mx-5 md:mx-0 py-4 md:py-0 md:mb-7 md:px-7 flex flex-col gap-3 border-t md:border-t-0 md:border-l border-line">
            {draft ? (
              <EventDraftForm range={dragRange} draft={draft} onChange={setDraft} onCancel={cancelDraft} onSave={saveDraft} />
            ) : (
              <>
                <div>
                  <h4 className="font-heading text-[22px] leading-8">{formatDateLabel(selectedDate, i18n.language)}</h4>
                  <p className="text-sm text-on-surface-variant">
                    {selectedEvents.length > 0 ? t("scheduleCount", { count: selectedEvents.length }) : t("noSchedule")}
                  </p>
                </div>

                {allEvents.length === 0 && (
                  <div>
                    <p className="text-[15px] text-on-surface-variant">
                      {t("noSavedEvents")}
                      <br />
                      {t("noSavedEventsHintPrefix")}<b className="text-on-surface">+</b>{t("noSavedEventsHintSuffix")}
                    </p>
                  </div>
                )}

                {selectedEvents.map((ev) => {
                  const cat = EVENT_CATEGORIES[ev.category]
                  const isCustom = isCustomEventId(ev.id)
                  const isSaved = savedIds.includes(ev.id)
                  const isMultiDay = ev.startDate !== ev.endDate
                  const excludedToday = !isCustom && isExcluded(ev, selectedIso)
                  return (
                    <div
                      key={ev.id}
                      className={`flex gap-3 pb-3.5 border-b border-line ${excludedToday ? "opacity-40" : ""}`}
                    >
                      <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                        <span className={`flex items-center gap-1.5 text-sm`}>
                          <span className={`w-2.5 h-2.5 rounded-full ${cat.dot}`} />
                          {t(`eventCategory.${ev.category}`)}
                        </span>
                        <span className={`font-bold leading-snug ${excludedToday ? "line-through" : ""}`}>
                          {ev.title}
                        </span>
                        {ev.location && (
                          <span className="text-sm text-on-surface-variant">
                            {ev.location}
                          </span>
                        )}
                        {isMultiDay && (
                          <span className="text-sm text-on-surface-variant">{formatDateRange(ev.startDate, ev.endDate, i18n.language)}</span>
                        )}
                        {isMultiDay && !isCustom && (
                          <button
                            type="button"
                            onClick={() => onToggleExcludedDate(ev.id, selectedIso)}
                            className="link w-fit text-sm"
                          >
                            {excludedToday ? t("reincludeDate") : t("excludeThisDate")}
                          </button>
                        )}
                      </div>
                      {isCustom ? (
                        <button
                          type="button"
                          onClick={() => onRemoveCustomEvent(ev.id)}
                          className="w-9 h-9 border border-outline-variant text-on-surface-variant hover:border-error hover:text-error flex items-center justify-center shrink-0 self-start"
                        >
                          <span className="material-symbols-outlined text-[20px]">delete</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onToggleSaved(ev.id)}
                          className={`w-9 h-9 border flex items-center justify-center shrink-0 self-start transition-colors ${
                            isSaved ? "bg-primary border-primary text-on-primary" : "border-outline-variant text-on-surface-variant"
                          }`}
                        >
                          <span className="material-symbols-outlined text-[20px]">{isSaved ? "check" : "add"}</span>
                        </button>
                      )}
                    </div>
                  )
                })}
              </>
            )}
          </div>
        </div>

        <div className="hidden md:block px-9 py-3 bg-surface-container-low text-sm shrink-0">
          {t("footerHint")}
        </div>
      </div>
    </div>
  )
}

function EventDraftForm({ range, draft, onChange, onCancel, onSave }) {
  const { t, i18n } = useTranslation("recommend")
  const { t: tCommon } = useTranslation("common")
  if (!range) return null
  return (
    <div className="flex flex-col gap-3">
      <div>
        <div>
          <h4 className="font-heading text-[22px] leading-8">{t("newScheduleTitle")}</h4>
          <p className="text-sm text-on-surface-variant">{formatDateRange(range.startDate, range.endDate, i18n.language)}</p>
        </div>
      </div>
      <input
        autoFocus
        value={draft.title}
        onChange={(e) => onChange({ ...draft, title: e.target.value })}
        placeholder={t("titlePlaceholder")}
        className="field"
      />
      <div className="flex flex-wrap gap-1.5">
        {Object.entries(EVENT_CATEGORIES).map(([key, cat]) => (
          <button
            key={key}
            type="button"
            onClick={() => onChange({ ...draft, category: key })}
            className={`btn btn-sm font-normal ${
              draft.category === key ? "border-primary text-primary" : ""
            }`}
          >
            <span className={`w-2.5 h-2.5 rounded-full ${cat.dot}`} />
            {t(`eventCategory.${key}`)}
          </button>
        ))}
      </div>
      <div className="flex justify-end gap-2 pt-1">
        <button type="button" onClick={onCancel} className="btn">
          {tCommon("actions.cancel")}
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={!draft.title.trim()}
          className="btn btn-primary"
        >
          {tCommon("actions.save")}
        </button>
      </div>
    </div>
  )
}

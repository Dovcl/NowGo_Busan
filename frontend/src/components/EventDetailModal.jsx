// "전체 행사" 카드를 누르면 뜨는 상세 팝업. 목록 카드는 한 줄로 잘리는 제목/장소만
// 보여주는데, 여기서는 전체 제목·주소·자세히 보기 링크(KOPIS 티켓 페이지 등)까지 보여준다.
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import Photo from "./Photo"
import { eventStatus, formatDateRange } from "../lib/events"
import { EVENT_CATEGORIES } from "../mock/events"
import { fetchEventById } from "../services/eventsService"

export default function EventDetailModal({ eventId, onClose, saved, onToggleSaved, onOpenCalendar }) {
  const { t } = useTranslation("recommend")
  const { t: tCommon } = useTranslation("common")
  const [event, setEvent] = useState(null)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    fetchEventById(eventId).then((e) => (e ? setEvent(e) : setNotFound(true)))
  }, [eventId])

  return (
    <div className="modal">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-surface w-full max-w-[460px] flex flex-col max-h-[90vh] overflow-hidden">
        {notFound ? (
          <div className="p-8 flex flex-col items-center gap-3 text-center">
            <p>{t("notFound")}</p>
            <button type="button" onClick={onClose} className="btn">
              {tCommon("actions.close")}
            </button>
          </div>
        ) : !event ? (
          <div className="p-10 flex justify-center">
            <span className="material-symbols-outlined animate-spin text-primary">progress_activity</span>
          </div>
        ) : (
          <EventDetailBody
            event={event}
            saved={saved}
            onToggleSaved={onToggleSaved}
            onClose={onClose}
            onOpenCalendar={onOpenCalendar}
          />
        )}
      </div>
    </div>
  )
}

function EventDetailBody({ event, saved, onToggleSaved, onClose, onOpenCalendar }) {
  const { t, i18n } = useTranslation("recommend")
  const status = eventStatus(event)

  return (
    <div className="overflow-y-auto">
      <Photo src={event.image} alt={event.title} eager className="w-full h-[260px]" />
      <button type="button" onClick={onClose} className="btn-icon absolute top-3.5 right-3.5 bg-surface">
        <span className="material-symbols-outlined">close</span>
      </button>

      <div className="p-6 flex flex-col gap-4">
        <div>
          <p className="flex items-center gap-1.5 text-sm">
            <span className={`w-2.5 h-2.5 rounded-full ${EVENT_CATEGORIES[event.category].dot}`} />
            {t(`eventCategory.${event.category}`)}
            <span className="ml-auto font-bold text-primary">{t(`eventStatus.${status.stateKey}`, { days: status.days })}</span>
          </p>
          <h3 className="section-title mt-1.5">{event.title}</h3>
        </div>

        <div className="border-t border-line">
          <p className="py-2.5 border-b border-line">{formatDateRange(event.startDate, event.endDate, i18n.language)}</p>
          {(event.venue || event.address) && (
            <div className="py-2.5 border-b border-line">
              {event.venue && <p>{event.venue}</p>}
              {event.address && event.address !== event.venue && <p className="text-sm text-on-surface-variant">{event.address}</p>}
            </div>
          )}
        </div>

        {event.sourceUrls.map(({ source, url }) => (
          <a key={url} href={url} target="_blank" rel="noreferrer" className="btn">
            {/* 병합된 행사는 링크가 2개 이상일 수 있어(다봄+KOPIS 등) 어느 사이트로
                가는지 소스명을 붙인다 — 하나뿐이면 굳이 "TourAPI에서 보기"라고
                안 밝혀도 되니 그냥 "자세히 보기"만 보여준다. */}
            {event.sourceUrls.length > 1
              ? t("viewDetailsAt", { source: t(`eventSource.${source}`, { defaultValue: source }) })
              : t("viewDetails")}
            <span className="material-symbols-outlined text-[18px]">open_in_new</span>
          </a>
        ))}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              onOpenCalendar(event.startDate, event.id)
              onClose()
            }}
            className="btn flex-1 px-2"
          >
            {t("viewInCalendar")}
          </button>
          <button type="button" onClick={onToggleSaved} className={`btn flex-1 px-2 ${saved ? "text-primary border-primary" : "btn-primary"}`}>
            {saved && <span className="material-symbols-outlined text-[18px]">check</span>}
            {saved ? t("saved") : t("wantToGo")}
          </button>
        </div>
      </div>
    </div>
  )
}

import { useTranslation } from "react-i18next"
import { shortTitle } from "../lib/weatherWarning"
import { timeAgo } from "../lib/timeAgo"

// 새 기상특보 1건을 화면 위에 띄우는 팝업. 누르면 종 목록이 열린다.
export default function AlertToast({ toast, onOpen, onDismiss }) {
  const { t } = useTranslation("common")

  if (!toast) return null

  return (
    <div
      role="alert"
      className="fixed top-4 inset-x-4 md:left-auto md:w-96 z-[100] bg-surface border border-outline-variant border-l-4 border-l-semantic-caution p-4 flex gap-3 items-start"
    >
      <span className="material-symbols-outlined text-semantic-caution shrink-0 filled-icon">warning</span>
      <button type="button" onClick={onOpen} className="flex-1 min-w-0 text-left">
        <span className="block text-base font-bold text-on-surface break-words">{shortTitle(toast.title)}</span>
        <span className="block text-sm text-on-surface-variant">
          {t("weatherWarning.title")} · {timeAgo(toast.issuedAt, t)}
        </span>
        {toast.moreCount > 0 && (
          <span className="block mt-1 text-sm font-bold text-primary">
            {t("weatherWarning.more", { count: toast.moreCount })}
          </span>
        )}
      </button>
      <button
        type="button"
        onClick={onDismiss}
        className="shrink-0 text-on-surface-variant hover:text-on-surface"
        aria-label={t("actions.close")}
      >
        <span className="material-symbols-outlined text-lg">close</span>
      </button>
    </div>
  )
}

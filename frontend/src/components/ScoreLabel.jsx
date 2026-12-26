import { useTranslation } from "react-i18next"
import { STATUS } from "../lib/status"

// NowGo Score 한 줄 표시: 상태색 점 + 점수 + 상태 이름
export default function ScoreLabel({ score, status, className = "" }) {
  const { t } = useTranslation("common")
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-bold text-on-surface ${className}`}>
      <span className={`w-3 h-3 rounded-full shrink-0 ${STATUS[status].bg}`} />
      <span className="text-lg leading-6">{score}</span>
      {t(`status.${status}`)}
    </span>
  )
}

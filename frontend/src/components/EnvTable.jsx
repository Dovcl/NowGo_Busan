import { useTranslation } from "react-i18next"
import { ENV_ROWS } from "../lib/envRows"

// 현재 날씨·대기질 표 — 상세 페이지와 지도 패널이 같이 쓴다
export default function EnvTable({ environment }) {
  const { t } = useTranslation("placeDetail")
  return (
    <dl className="grid grid-cols-2 gap-x-5 lg:gap-x-8 text-sm lg:text-base">
      {ENV_ROWS.map((row) => {
        const value = row.get(environment, t)
        if (!value) return null
        return (
          <div key={row.labelKey} className="flex flex-wrap justify-between gap-x-2.5 py-2.5 border-b border-line">
            <dt className="text-on-surface-variant">{t(`envRows.${row.labelKey}`)}</dt>
            <dd className="font-bold">{value}</dd>
          </div>
        )
      })}
    </dl>
  )
}

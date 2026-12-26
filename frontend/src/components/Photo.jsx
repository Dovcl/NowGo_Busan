import { useTranslation } from "react-i18next"

// 장소·행사 사진. 사진이 없는 곳은 같은 크기의 빈 칸에 "사진 없음"을 보여준다.
export default function Photo({ src, alt, className = "", eager = false }) {
  const { t } = useTranslation("common")
  if (!src) {
    return (
      <span className={`flex items-center justify-center text-center bg-surface-container text-on-surface-variant text-[13px] ${className}`}>
        {t("noPhoto")}
      </span>
    )
  }
  return <img className={`block object-cover bg-surface-container ${className}`} src={src} alt={alt} loading={eager ? "eager" : "lazy"} />
}

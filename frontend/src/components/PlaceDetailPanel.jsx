// 지도에서 마커를 클릭했을 때 좌측에 뜨는 미리보기 패널 (구글 지도 스타일).
// 전체 정보(방문객 팁/주변 맛집/AI 예측 등)는 상세페이지(/place/:id)로 링크만 걸고,
// 여기서는 핵심 정보(사진/주소/이용정보/실시간 환경)만 보여준다.
import { Link } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { usePlaceDetail } from "../hooks/usePlaceDetail"
import { useSaveButton } from "../hooks/useSaveButton"
import { ENV_GROUP_STYLE, DEFAULT_ENV_GROUP_STYLE } from "../lib/envGroup"
import { findNearbyPlaces } from "../lib/nearbyPlaces"
import { scoreToStatus } from "../lib/status"
import EnvTable from "./EnvTable"
import Photo from "./Photo"
import ScoreLabel from "./ScoreLabel"
import SaveToListModal from "./SaveToListModal"

// place.score는 여러 활동 중 가장 낮은 점수(placesService.js::worstActivity) —
// 신호등 caution/danger 경계와 동일한 70점 기준으로 대체 관광지를 제안한다.
const LOW_SCORE_THRESHOLD = 70

const INFO_ROWS = ["usetime", "restdate", "parking", "usefee"]

function directionsUrl(place) {
  return `https://map.kakao.com/link/to/${encodeURIComponent(place.name)},${place.lat},${place.lng}`
}

export default function PlaceDetailPanel({ placeId, anchorPlace, places, onClose }) {
  const { t } = useTranslation("placeDetail")
  const { place, environment } = usePlaceDetail(placeId)
  const { isSaved, showModal, handleClick, closeModal } = useSaveButton(place?.id)

  // anchorPlace(지도 마커의 실제 좌표)를 기준으로 찾는다 — place는 mock 큐레이션 장소일 때
  // 좌표가 없을 수 있어서(usePlaceDetail 참고) 후보 검색엔 항상 실제 좌표를 쓴다.
  const showAlternatives = place?.score != null && place.score <= LOW_SCORE_THRESHOLD
  const alternatives = showAlternatives ? findNearbyPlaces(anchorPlace, places ?? []) : []

  return (
    <aside className="absolute md:relative inset-0 md:inset-auto z-20 w-full md:w-[360px] h-full shrink-0 bg-surface border-r border-line flex flex-col overflow-y-auto">
      {place === undefined && (
        <div className="flex-1 flex items-center justify-center">
          <span className="material-symbols-outlined animate-spin text-primary">progress_activity</span>
        </div>
      )}

      {place === null && (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 p-6 text-center">
          <p className="text-on-surface-variant">{t("notFound")}</p>
          <button type="button" onClick={onClose} className="link">
            {t("backToMap")}
          </button>
        </div>
      )}

      {place && (
        <>
          <div className="relative shrink-0">
            <Photo src={place.image} alt={place.name} eager className="w-full h-[240px]" />
            <button type="button" onClick={onClose} className="btn-icon absolute top-3 left-3 bg-surface">
              <span className="material-symbols-outlined">arrow_back</span>
            </button>
          </div>

          <div className="px-6 py-5 flex flex-col gap-6">
            <div>
              <h1 className="section-title">{place.name}</h1>
              <p className="text-sm text-on-surface-variant">{place.category}</p>
              {place.score != null && <ScoreLabel score={place.score} status={place.status ?? scoreToStatus(place.score)} className="mt-2" />}
            </div>

            {/* Actions */}
            <div className="grid grid-cols-2 gap-2">
              <a href={directionsUrl(place)} target="_blank" rel="noreferrer" className="btn btn-primary">
                {t("directions")}
              </a>
              <button type="button" onClick={handleClick} className={`btn ${isSaved ? "text-primary border-primary" : ""}`}>
                <span className={`material-symbols-outlined text-[20px] ${isSaved ? "filled-icon" : ""}`}>{isSaved ? "bookmark" : "bookmark_add"}</span>
                {isSaved ? t("saved") : t("save")}
              </button>
              <Link to={`/place/${place.id}`} className="btn col-span-2">
                {t("details")}
              </Link>
            </div>

            {showModal && <SaveToListModal contentid={place.id} onClose={closeModal} />}

            {/* Address / info */}
            <div className="text-[15px] border-t border-line">
              {place.addr && <p className="py-2.5 border-b border-line">{place.addr}</p>}
              {INFO_ROWS.map(
                (key) =>
                  place.info?.[key] && (
                    <div key={key} className="flex gap-4 py-2.5 border-b border-line">
                      <span className="w-16 shrink-0 text-on-surface-variant">{t(`infoRow.${key}`)}</span>
                      <span className="min-w-0">{place.info[key]}</span>
                    </div>
                  )
              )}
              {place.homepage && (
                <a href={place.homepage} target="_blank" rel="noreferrer" className="block py-2.5 text-primary hover:underline break-all">
                  {place.homepage}
                </a>
              )}
            </div>

            {/* Live environment */}
            {environment && (
              <div>
                <h3 className="font-bold mb-1">{t("weatherAirTitle")}</h3>
                <EnvTable environment={environment} />
              </div>
            )}

            {showAlternatives && alternatives.length > 0 && (
              <div>
                <h3 className="font-bold mb-1">{t("alternativesTitle")}</h3>
                {alternatives.map((alt) => {
                  const style = ENV_GROUP_STYLE[alt.mapGroup] ?? DEFAULT_ENV_GROUP_STYLE
                  return (
                    <Link key={alt.id} to={`/place/${alt.id}`} className="flex items-center gap-2.5 py-2.5 border-b border-line text-[15px] hover:text-primary">
                      <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: style.color }} />
                      <span className="flex-1 truncate">{alt.name}</span>
                    </Link>
                  )
                })}
              </div>
            )}
          </div>
        </>
      )}
    </aside>
  )
}

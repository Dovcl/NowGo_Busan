import { Link, useNavigate, useParams } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { usePlaceDetail } from "../hooks/usePlaceDetail"
import { useSaveButton } from "../hooks/useSaveButton"
import { STATUS, scoreToStatus } from "../lib/status"
import { weatherCondition } from "../lib/weather"
import EnvTable from "../components/EnvTable"
import Photo from "../components/Photo"
import SaveToListModal from "../components/SaveToListModal"

const SCORE_ROWS = ["air", "temp", "rain", "uv"]

const INFO_ROWS = ["usetime", "restdate", "parking", "usefee"]

export default function PlaceDetail() {
  const { placeId } = useParams()
  // Keying by placeId remounts this subtree on navigation between places,
  // so state naturally resets instead of needing a manual setState in an effect.
  return <PlaceDetailView key={placeId} placeId={placeId} />
}

function PlaceDetailView({ placeId }) {
  const { t } = useTranslation("placeDetail")
  const { t: tCommon } = useTranslation("common")
  const navigate = useNavigate()
  const { place, environment } = usePlaceDetail(placeId)
  const { isSaved, showModal, handleClick, closeModal } = useSaveButton(place?.id)

  if (place === undefined) return null
  if (place === null) {
    return (
      <div className="h-full overflow-y-auto flex items-center justify-center">
        <p className="text-on-surface-variant">{t("notFound")}</p>
      </div>
    )
  }

  const statusKey = place.score != null ? place.status ?? scoreToStatus(place.score) : null
  // 실제 관광지는 nowgoBreakdown(air/temp/rain/uv), mock 큐레이션
  // 장소는 예전 breakdown(air/weather/uv/water/crowd) — 키가 다른
  // 축(temp/rain 등)은 mock 쪽에 없어서 자연히 안 그려질 뿐 에러는 안 남.
  const scores = place.nowgoBreakdown ?? place.breakdown

  return (
    <div className="h-full overflow-y-auto">
      <div className="relative">
        <Photo src={place.image} alt={place.name} eager className="w-full h-[300px] lg:h-[560px]" />
        <button type="button" onClick={() => navigate(-1)} className="lg:hidden btn-icon absolute left-3 top-3 bg-surface">
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
      </div>

      <div className="page lg:pt-7">
        <div className="lg:flex justify-between items-start gap-10 mb-9 lg:mb-14">
          <div>
            <h1 className="font-heading text-[36px] leading-[48px] lg:text-[60px] lg:leading-[76px] tracking-[-0.03em]">{place.name}</h1>
            <p className="text-on-surface-variant mt-1">{[place.category, place.envTag].filter(Boolean).join(", ")}</p>
          </div>
          {statusKey && (
            <div className="shrink-0 mt-4 lg:mt-0">
              <p className="text-sm text-on-surface-variant">NowGo Score</p>
              <div className="flex items-center gap-5">
                <p>
                  <span className="font-heading text-[60px] leading-[68px]">{place.score}</span>
                  <span className="text-on-surface-variant ml-1.5">/ 100</span>
                </p>
                <span className="flex items-center gap-1.5 text-sm font-bold">
                  <span className={`w-3 h-3 rounded-full ${STATUS[statusKey].bg}`} />
                  {tCommon(`status.${statusKey}`)}
                </span>
              </div>
              <p className="text-sm text-on-surface-variant">{t(`statusMessage.${statusKey}`)}</p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_minmax(300px,400px)] gap-x-14">
          {/* 왼쪽: 점수 이유, 지표, 팁, 맛집 */}
          <div className="min-w-0">
            {place.nowgoActivities?.some((a) => a.nowscore != null) && (
              <Section title={t("scoreReasonTitle")}>
                <div className="flex flex-col gap-1.5">
                  {place.nowgoActivities.map((activity) => {
                    if (activity.nowscore == null) return null
                    // safe면 가장 좋았던 축을, caution/danger면 가장 낮았던 축을 근거로 든다.
                    const useBest = activity.status === "safe"
                    const axis = useBest ? activity.best_axis : activity.worst_axis
                    const score = useBest ? activity.best_score : activity.worst_score
                    const label = axis === "activity" ? t(`activityType.${activity.activity_type}`) : t(`scoreRow.${axis}`)
                    return (
                      <p key={activity.activity_type}>
                        {activity.activity_type !== "general" && (
                          <strong>{t(`activityType.${activity.activity_type}`)}: </strong>
                        )}
                        {t(`scoreReason.${activity.status}`, { label, score })}
                      </p>
                    )
                  })}
                  {place.nowgoTips?.map((code) => <p key={code}>{t(`tip.${code}`)}</p>)}
                </div>
              </Section>
            )}

            {scores && (
              <Section title={t("breakdownTitle")}>
                {SCORE_ROWS.map(
                  (key) => scores[key] != null && <ScoreBar key={key} label={t(`scoreRow.${key}`)} value={scores[key]} status={scoreToStatus(scores[key])} />
                )}
              </Section>
            )}

            {/* 해안 관광지는 활동(해수욕/서핑/바다여행)마다 점수가 다를 수 있어 하나로
                합치지 않고 전부 보여준다 — 맨 위 대표 점수는 그중 최저값(placesService.js). */}
            {place.nowgoActivities?.length > 0 && (
              <Section title={t("activitiesTitle")}>
                {place.nowgoActivities.map(
                  (a) => a.nowscore != null && <ScoreBar key={a.activity_type} label={t(`activityType.${a.activity_type}`)} value={a.nowscore} status={a.status} />
                )}
              </Section>
            )}

            {place.tips && (
              <Section title={t("tipsTitle")}>
                {place.tips.map((tip) => (
                  <div key={tip.label} className="py-3 border-b border-line">
                    <p className="font-bold">{tip.label}</p>
                    <p>{tip.text}</p>
                  </div>
                ))}
              </Section>
            )}

            {place.nearbyFood && (
              <Section title={t("nearbyFoodTitle")}>
                <div className="grid grid-cols-3 gap-2">
                  {place.nearbyFood.map((food) => (
                    <div key={food.name} className="min-w-0">
                      <Photo src={food.image} alt={food.name} className="w-full h-[84px] lg:h-40" />
                      <p className="mt-2.5 text-sm lg:text-base font-bold leading-snug">{food.name}</p>
                      <p className="text-sm text-on-surface-variant">{food.distance}</p>
                    </div>
                  ))}
                </div>
              </Section>
            )}
          </div>

          {/* 오른쪽: 이용 정보, 날씨, 예보, 대체 관광지 */}
          <div className="min-w-0">
            {place.info && (
              <Section title={t("infoTitle")}>
                {INFO_ROWS.map(
                  (key) =>
                    place.info[key] && (
                      <div key={key} className="flex gap-4 py-2.5 border-b border-line">
                        <span className="w-20 shrink-0 text-on-surface-variant">{t(`infoRow.${key}`)}</span>
                        <span className="min-w-0">{place.info[key]}</span>
                      </div>
                    )
                )}
              </Section>
            )}

            {environment && (
              <Section title={t("weatherAirTitle")}>
                <EnvTable environment={environment} />
              </Section>
            )}

            {environment?.weather?.forecast?.length > 0 && (
              <Section title={t("forecastTitle")}>
                <p className="-mt-2 text-sm text-on-surface-variant">{t("forecastSubtitle")}</p>
                <div className="flex justify-between gap-1 mt-4 overflow-x-auto">
                  {environment.weather.forecast.map((slot) => (
                    <div key={`${slot.hour}`} className="flex flex-col items-center gap-2 shrink-0 w-12 text-sm">
                      <span>{t("hourSuffix", { hour: slot.hour })}</span>
                      <span className="material-symbols-outlined">{weatherCondition(slot.sky, slot.precipitationType).icon}</span>
                      <span className="text-[17px] font-bold">{Math.round(slot.temperature)}°</span>
                      {slot.precipitationProb > 0 && <span className="text-primary">{slot.precipitationProb}%</span>}
                    </div>
                  ))}
                </div>
              </Section>
            )}

            <div className="flex gap-2 mb-9">
              <button type="button" className="btn btn-primary flex-1">
                {t("directionsButton")}
              </button>
              <button type="button" onClick={handleClick} className={`btn flex-1 ${isSaved ? "text-primary border-primary" : ""}`}>
                <span className={`material-symbols-outlined text-[20px] ${isSaved ? "filled-icon" : ""}`}>{isSaved ? "bookmark" : "bookmark_add"}</span>
                {isSaved ? t("saved") : t("save")}
              </button>
            </div>
            {showModal && <SaveToListModal contentid={place.id} onClose={closeModal} />}

            {place.alternatives && (
              <Section title={t("alternativesTitle")}>
                {place.alternatives.map((alt) => (
                  <div key={alt.id} className="flex items-center gap-3 py-3 border-b border-line">
                    <Photo src={alt.image} alt={alt.name} className="w-[68px] h-[52px] shrink-0" />
                    <div className="min-w-0">
                      <p className="font-bold">{alt.name}</p>
                      <p className="text-sm">{t("altScoreLabel", { score: alt.score, status: tCommon(`status.${alt.status}`) })}</p>
                    </div>
                  </div>
                ))}
              </Section>
            )}
          </div>
        </div>

        <Link to="/" className="link">
          {t("backToHome")}
        </Link>
      </div>
    </div>
  )
}

function Section({ title, children }) {
  return (
    <section className="mb-9">
      <h2 className="section-title mb-3.5">{title}</h2>
      {children}
    </section>
  )
}

function ScoreBar({ label, value, status }) {
  return (
    <div className="flex items-center gap-4 py-2">
      <span className="w-[100px] shrink-0">{label}</span>
      <div className="flex-1 h-1 bg-surface-container">
        <div className={`h-full ${STATUS[status].bg}`} style={{ width: `${value}%` }} />
      </div>
      <span className="w-11 text-right font-bold">{value}</span>
    </div>
  )
}

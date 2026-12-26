// 홈 화면 TOP10의 "전체 보기" — 같은 데이터(fetchTopPlaces)를 자르지 않고 전부 보여준다.
// 실내/음식점 등 점수 없는 장소는 fetchTopPlaces 자체가 이미 걸러서 내려주므로, 유형
// 필터도 실제로 나오는 값(해변/산/도심)만 둔다 — 실내를 넣어봤자 항상 0건이라 장식이 됨.
import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { fetchTopPlaces } from "../services/placesService"
import Photo from "../components/Photo"
import ScoreLabel from "../components/ScoreLabel"

const PAGE_SIZE = 20
const ENV_GROUPS = ["해변", "산", "도심"]

export default function ScoreRanking() {
  const { t, i18n } = useTranslation("ranking")
  const { t: tCommon } = useTranslation("common")
  const [places, setPlaces] = useState([])
  const [loading, setLoading] = useState(true)
  const [envFilter, setEnvFilter] = useState([]) // 비어있으면 전체
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  useEffect(() => {
    setLoading(true)
    fetchTopPlaces(Infinity).then((data) => {
      setPlaces(data)
      setLoading(false)
    })
  }, [i18n.language])

  // 필터를 바꾸면 이전 필터 기준으로 늘려둔 "더 보기" 페이지 수를 초기화한다.
  useEffect(() => setVisibleCount(PAGE_SIZE), [envFilter])

  // 순위(place.rank)는 필터와 무관하게 항상 "전체 210곳 중 몇 위"를 그대로 보여준다 —
  // 필터링해도 다시 1위부터 매기면 실제 순위와 어긋나 오해를 줄 수 있어서.
  const filtered = useMemo(
    () => (envFilter.length === 0 ? places : places.filter((p) => envFilter.includes(p.envGroup4))),
    [places, envFilter]
  )
  const visible = filtered.slice(0, visibleCount)

  function toggleEnv(group) {
    setEnvFilter((prev) => (prev.includes(group) ? prev.filter((g) => g !== group) : [...prev, group]))
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="page">
        <div className="mb-7">
          <h1 className="page-title">{t("title")}</h1>
          <p className="text-on-surface-variant mt-1.5">
            {loading ? tCommon("actions.loading") : t("resultUnit", { count: filtered.length })}
          </p>
        </div>

        <div className="flex flex-col lg:flex-row gap-5 lg:gap-9">
          <aside className="lg:w-[120px] shrink-0 flex flex-wrap items-center lg:flex-col lg:items-start gap-x-5 gap-y-2 lg:gap-y-3.5">
            <span className="font-bold">{t("typeLabel")}</span>
            {ENV_GROUPS.map((group) => (
              <label key={group} className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={envFilter.includes(group)} onChange={() => toggleEnv(group)} className="w-5 h-5 accent-primary" />
                {tCommon(`envGroup.${group}`)}
              </label>
            ))}
            {envFilter.length > 0 && (
              <button type="button" onClick={() => setEnvFilter([])} className="link">
                {t("resetLabel")}
              </button>
            )}
          </aside>

          <div className="flex-1 min-w-0">
            {loading ? (
              <div className="py-20 text-center text-on-surface-variant">{tCommon("actions.loading")}</div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-20 text-center">
                <span className="material-symbols-outlined text-3xl text-on-surface-variant">query_stats</span>
                <p className="text-on-surface-variant">{t("empty")}</p>
              </div>
            ) : (
              <>
                <div className="border-t border-line">
                  {visible.map((place) => (
                    <RankedPlaceRow key={place.id} place={place} />
                  ))}
                </div>
                {visibleCount < filtered.length && (
                  <div className="flex justify-center mt-7">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                      className="btn"
                    >
                      {t("loadMore", { visible: visible.length, total: filtered.length })}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// 음악 차트류 UI처럼 순위·이름·점수만 한 줄에 압축 — 카드형(큰 이미지)이라 스크롤이
// 너무 길어진다는 피드백으로 교체. 썸네일은 식별용으로 작게만 남긴다.
function RankedPlaceRow({ place }) {
  return (
    <Link to={`/place/${place.id}`} className="group flex items-center gap-3 lg:gap-[18px] py-3 border-b border-line">
      <span className="w-[34px] shrink-0 font-heading text-2xl text-primary">{place.rank}</span>
      <Photo src={place.image} alt={place.name} className="w-[92px] h-[68px] lg:w-[132px] lg:h-[88px] shrink-0" />
      <div className="flex-1 min-w-0">
        <h3 className="font-bold leading-snug group-hover:text-primary transition-colors">{place.name}</h3>
        <p className="text-sm text-on-surface-variant">{place.category}</p>
      </div>
      <ScoreLabel score={place.score} status={place.status} className="shrink-0" />
    </Link>
  )
}

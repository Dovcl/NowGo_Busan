import { useEffect, useMemo, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { fetchPlaces } from "../services/placesService"
import { scoreToStatus } from "../lib/status"
import Photo from "../components/Photo"
import ScoreLabel from "../components/ScoreLabel"
import { matchRank } from "../lib/placeSearch"

const ENV_GROUPS = ["해변", "산", "도심", "실내"]
const PAGE_SIZE = 20

export default function SearchResults() {
  const { t, i18n } = useTranslation("search")
  const { t: tCommon } = useTranslation("common")
  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get("q") ?? ""
  const [input, setInput] = useState(q)
  const [places, setPlaces] = useState([])
  const [loading, setLoading] = useState(true)
  const [envFilter, setEnvFilter] = useState([]) // 비어있으면 전체
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  useEffect(() => {
    fetchPlaces().then((data) => {
      setPlaces(data)
      setLoading(false)
    })
  }, [i18n.language])

  useEffect(() => setInput(q), [q])

  const query = q.trim().toLowerCase()
  const filtered = useMemo(() => {
    let result = places
    if (query) {
      result = result
        .map((p) => ({ p, rank: matchRank(p, query) }))
        .filter(({ rank }) => rank !== null)
        .sort((a, b) => a.rank - b.rank)
        .map(({ p }) => p)
    }
    if (envFilter.length > 0) {
      result = result.filter((p) => envFilter.includes(p.envGroup4))
    }
    return result
  }, [places, query, envFilter])

  // 검색어나 필터가 바뀌면 "더보기"로 늘려뒀던 개수를 처음으로 되돌린다.
  useEffect(() => setVisibleCount(PAGE_SIZE), [query, envFilter])

  const visible = filtered.slice(0, visibleCount)

  function handleSubmit(e) {
    e.preventDefault()
    const next = input.trim()
    setSearchParams(next ? { q: next } : {})
  }

  function toggleEnv(group) {
    setEnvFilter((prev) => (prev.includes(group) ? prev.filter((g) => g !== group) : [...prev, group]))
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="page">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5 mb-7">
          <div>
            <h1 className="page-title">{t("title")}</h1>
            {!loading && (
              <p className="text-on-surface-variant mt-1.5">
                {query ? (
                  <>
                    “{q}” <span className="font-bold text-on-surface">{t("resultUnit", { count: filtered.length })}</span>
                  </>
                ) : (
                  t("resultUnit", { count: filtered.length })
                )}
              </p>
            )}
          </div>
          <form onSubmit={handleSubmit} className="relative w-full lg:w-[340px] shrink-0">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">
              search
            </span>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("searchPlaceholder")}
              className="field pl-10 pr-10"
            />
            {input && (
              <button
                type="button"
                onClick={() => {
                  setInput("")
                  setSearchParams({})
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            )}
          </form>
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
                <span className="material-symbols-outlined text-3xl text-on-surface-variant">search_off</span>
                <p className="text-on-surface-variant">
                  {query ? t("noResultsForQuery", { q }) : t("noResultsFiltered")}
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 xl:grid-cols-3 gap-x-2 gap-y-7 lg:gap-x-5 lg:gap-y-9">
                  {visible.map((place) => (
                    <PlaceCard key={place.id} place={place} />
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

function PlaceCard({ place }) {
  const { t } = useTranslation("search")

  return (
    <Link to={`/place/${place.id}`} className="group flex flex-col min-w-0">
      <Photo src={place.image} alt={place.name} className="w-full h-[130px] lg:h-[210px]" />
      <h3 className="mt-2.5 font-bold group-hover:text-primary transition-colors">{place.name}</h3>
      <p className="text-sm text-on-surface-variant truncate">{place.addr}</p>
      {place.info?.usetime && <p className="text-sm text-on-surface-variant truncate">{t("usetime", { value: place.info.usetime })}</p>}
      <div className="mt-auto pt-1.5 flex flex-wrap items-center justify-between gap-x-2 text-sm text-on-surface-variant">
        {/* is_env_target=false인 장소(음식점 등)는 score가 null(placesService.js 참고) */}
        {place.score != null ? <ScoreLabel score={place.score} status={place.status ?? scoreToStatus(place.score)} /> : <span>{place.envTag}</span>}
        <span>{place.category}</span>
      </div>
    </Link>
  )
}

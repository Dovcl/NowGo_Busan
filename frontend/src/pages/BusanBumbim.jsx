import { useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { fetchPlaces } from "../services/placesService"
import { fetchEnvironment, fetchTrafficHistory } from "../services/environmentService"
import { demoTrafficFor, demoHistoryCurveFor } from "../lib/bumbimDemoData"
import { useKakaoMap } from "../hooks/useKakaoMap"

// TourAPI sigungucode(부산 16개 구·군) — backend/etl/seed_data/tour_areaCode2_busan_sigungu.csv와 동일
// 이름은 t(`districts.${code}`, {ns: "bumbim"})로 조회.
const DISTRICTS = [
  { code: 12 },
  { code: 16 },
  { code: 15 },
  { code: 11 },
  { code: 5 },
  { code: 14 },
  { code: 7 },
  { code: 6 },
  { code: 4 },
  { code: 8 },
  { code: 10 },
  { code: 2 },
  { code: 1 },
  { code: 13 },
  { code: 9 },
  { code: 3 },
]

// s_traffic(0~1, 높을수록 원활) → "혼잡 지수"(0~100, 높을수록 혼잡)로 뒤집어 표시.
// 인구수가 아니라 도로 원활도 기반 지수라는 걸 문구로 항상 같이 알려준다.
// Tailwind는 소스에 리터럴로 등장하는 클래스명만 인식해서 색 클래스를 통째로 적어둔다
// (status.js의 STATUS와 동일 패턴). 색은 점·막대에만 쓰고 글자는 항상 진한 색.
// label/adjective는 t(`trafficTier.label.${key}`)/t(`trafficTier.adjective.${key}`)로 조회.
const TRAFFIC_TIERS = [
  { max: 30, key: "light", bg: "bg-semantic-safe" },
  { max: 60, key: "moderate", bg: "bg-semantic-caution" },
  { max: 80, key: "busy", bg: "bg-traffic-busy" },
  { max: 100, key: "veryBusy", bg: "bg-semantic-danger" },
]

function congestionOf(env) {
  const sTraffic = env?.trafficCongestion?.sTraffic
  return sTraffic != null ? Math.round((1 - sTraffic) * 100) : null
}

function trafficTier(congestion) {
  if (congestion == null) return null
  return TRAFFIC_TIERS.find((t) => congestion <= t.max) ?? TRAFFIC_TIERS[TRAFFIC_TIERS.length - 1]
}

const MAX_SPOTS = 6

export default function BusanBumbim() {
  const { t, i18n } = useTranslation("bumbim")
  const [districtCode, setDistrictCode] = useState(12)
  const [spots, setSpots] = useState([])
  const [spotEnvs, setSpotEnvs] = useState({})
  const [focalSpotId, setFocalSpotId] = useState(null)
  const [loadingSpots, setLoadingSpots] = useState(false)
  const [loadError, setLoadError] = useState(false)
  // 실제 관광지 이름·좌표는 그대로 쓰고 혼잡도 숫자만 가상으로 채우는 팀 데모용 모드.
  // baseline이 cold-start라 지금은 전부 district_fallback으로 똑같은 값만 나오는데,
  // baseline이 몇 주 쌓였을 때 화면이 어떻게 갈리는지 팀원들에게 미리 보여주기 위함.
  const [demoMode, setDemoMode] = useState(false)

  useEffect(() => {
    setLoadingSpots(true)
    setLoadError(false)
    setSpotEnvs({})
    setFocalSpotId(null)
    fetchPlaces({ sigungucode: districtCode })
      .then((places) => {
        const withCoords = places.filter((p) => p.lat != null && p.lng != null)
        // 실제 관광 목적 장소만 우선(음식점 등 제외) — 결과가 너무 적으면 전체로 폴백
        const curated = withCoords.filter((p) => p.isEnvTarget)
        setSpots((curated.length >= 2 ? curated : withCoords).slice(0, MAX_SPOTS))
        setLoadingSpots(false)
      })
      .catch(() => {
        // 백엔드가 꺼져있는 등 네트워크 실패 시 무한 "불러오는 중"에 갇히지 않도록
        setLoadingSpots(false)
        setLoadError(true)
      })
  }, [districtCode, i18n.language])

  useEffect(() => {
    if (spots.length === 0) return

    if (demoMode) {
      const map = {}
      spots.forEach((s) => {
        map[s.id] = { trafficCongestion: demoTrafficFor(s) }
      })
      setSpotEnvs(map)
      return
    }

    Promise.allSettled(spots.map((s) => fetchEnvironment(s.lat, s.lng))).then((results) => {
      const map = {}
      results.forEach((r, i) => {
        if (r.status === "fulfilled") map[spots[i].id] = r.value
      })
      setSpotEnvs(map)
    })
  }, [spots, demoMode])

  const focalSpot = spots.find((s) => s.id === focalSpotId) ?? spots[0] ?? null
  const focalEnv = focalSpot ? spotEnvs[focalSpot.id] : null
  const traffic = focalEnv?.trafficCongestion
  const congestion = congestionOf(focalEnv)
  const tier = trafficTier(congestion)
  const district = DISTRICTS.find((d) => d.code === districtCode)

  return (
    <div className="h-full overflow-y-auto">
      <div className="page flex flex-col lg:flex-row gap-6 lg:gap-9">
        {/* 지역 선택 — 모바일은 16개 구·군 세로 목록이 본문 위를 다 차지해버려서 드롭다운으로,
            데스크톱은 옆 공간이 충분해서 목록 그대로. */}
        <aside className="w-full lg:w-[132px] shrink-0">
          <h2 className="font-bold mb-2.5">{t("districtSelectTitle")}</h2>
          <select value={districtCode} onChange={(e) => setDistrictCode(Number(e.target.value))} className="lg:hidden field">
            {DISTRICTS.map((d) => (
              <option key={d.code} value={d.code}>
                {t(`districts.${d.code}`)}
              </option>
            ))}
          </select>
          <ul className="hidden lg:block">
            {DISTRICTS.map((d) => (
              <li key={d.code}>
                <button
                  type="button"
                  onClick={() => setDistrictCode(d.code)}
                  className={`w-full text-left px-2.5 py-1.5 transition-colors ${
                    d.code === districtCode ? "bg-primary text-on-primary font-bold" : "hover:text-primary"
                  }`}
                >
                  {t(`districts.${d.code}`)}
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[13px] text-on-surface-variant">
            {t("sidebarNoteLine1")}
            <br />
            {t("sidebarNoteLine2")}
            <br />
            {t("sidebarNoteLine3")}
          </p>
        </aside>

        {/* 메인 콘텐츠 */}
        <div className="flex-1 min-w-0 flex flex-col gap-6">
          <DemoModeBanner demoMode={demoMode} onToggle={() => setDemoMode((v) => !v)} />

          {loadError ? (
            <div className="p-6 bg-surface-container-low">
              <p className="font-bold">{t("backendErrorTitle")}</p>
              <p className="mt-1 text-sm text-on-surface-variant">{t("backendErrorBody")}</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 xl:grid-cols-[1fr_300px] gap-9">
                <div className="min-w-0 flex flex-col gap-9">
                  <FocalCard spot={focalSpot} district={district} congestion={congestion} tier={tier} traffic={traffic} loading={loadingSpots} />
                  <HistoryCard focalSpot={focalSpot} demoMode={demoMode} />
                </div>
                <div className="min-w-0 flex flex-col gap-7">
                  <MapPanel spots={spots} spotEnvs={spotEnvs} focalSpot={focalSpot} onSelect={setFocalSpotId} />
                  <ChoiceList spots={spots} spotEnvs={spotEnvs} focalSpotId={focalSpot?.id} onSelect={setFocalSpotId} />
                </div>
              </div>

              <RecommendationCards spots={spots} spotEnvs={spotEnvs} onSelect={setFocalSpotId} />
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function FocalCard({ spot, district, congestion, tier, traffic, loading }) {
  const { t } = useTranslation("bumbim")
  if (loading || !spot) {
    return <p className="flex items-center justify-center h-64 text-on-surface-variant">{t("loading")}</p>
  }

  const isDistrictFallback = traffic?.status === "district_fallback"

  return (
    <div>
      <h1 className="font-heading text-[27px] leading-9 lg:text-[32px] lg:leading-[44px] tracking-[-0.02em]">
        {tier
          ? `${t("focalTitlePrefix", { name: spot.name })}${t(`trafficTier.adjective.${tier.key}`)}${t("focalTitleSuffix")}`
          : t("focalTitleCollecting", { name: spot.name })}
      </h1>
      <p className="mt-1 text-sm text-on-surface-variant">
        {t("recentHourBasis", { district: district ? t(`districts.${district.code}`) : "" })}
        {isDistrictFallback && t("districtFallbackNote")}
      </p>
      {traffic?.nearbyEvent && <p className="mt-1 text-sm font-bold text-primary">{t("nearbyEvent", { event: traffic.nearbyEvent })}</p>}

      <div className="mt-5 grid sm:grid-cols-[4fr_5fr] gap-x-9 gap-y-5">
        {congestion != null ? (
          <CongestionIndex congestion={congestion} tier={tier} />
        ) : (
          <p className="sm:col-span-2 py-8 text-on-surface-variant">{t("noRoadData")}</p>
        )}

        {!isDistrictFallback && congestion != null && (
          <div>
            <InfoRow label={t("infoCard.slowerThanUsual")} sub={t("infoCard.vsBaseline")} value={`+${congestion}%`} />
            <InfoRow label={t("infoCard.currentSpeed")} sub={t("infoCard.nearbyRoadAvg")} value={fmtSpeed(traffic?.currentSpeed)} />
            <InfoRow label={t("infoCard.usualSpeed")} sub={t("infoCard.dowHourBaseline")} value={fmtSpeed(traffic?.baselineSpeed)} />
            <InfoRow label={t("infoCard.congestedSection")} sub={t("infoCard.lowestSpeedLink")} value={traffic?.congestedRoadName ?? t("infoCard.noInfo")} />
          </div>
        )}
      </div>
    </div>
  )
}

function fmtSpeed(v) {
  return v != null ? `${v.toFixed(1)}km/h` : "-"
}

// 혼잡 단계: 색 점 + 이름
function TierLabel({ tier }) {
  const { t } = useTranslation("bumbim")
  return (
    <span className="flex items-center gap-1.5 text-sm font-bold whitespace-nowrap">
      <span className={`w-3 h-3 rounded-full shrink-0 ${tier.bg}`} />
      {t(`trafficTier.label.${tier.key}`)}
    </span>
  )
}

function CongestionIndex({ congestion, tier }) {
  const { t } = useTranslation("bumbim")
  return (
    <div>
      <p className="text-sm text-on-surface-variant">{t("indexLabel")}</p>
      <div className="flex items-end gap-4">
        <p>
          <span className="font-heading text-[72px] leading-[76px]">{congestion}</span>
          <span className="ml-1.5 text-on-surface-variant">/ 100</span>
        </p>
        <span className="pb-2">
          <TierLabel tier={tier} />
        </span>
      </div>
      <div className="h-1 mt-2 bg-surface-container">
        <div className={`h-full ${tier.bg}`} style={{ width: `${congestion}%` }} />
      </div>
      <p className="mt-2 text-sm text-on-surface-variant">{t("gaugeNote")}</p>
    </div>
  )
}

function InfoRow({ label, sub, value }) {
  return (
    <div className="flex justify-between items-center gap-4 py-2 border-b border-line">
      <span>
        {label}
        <span className="block text-[13px] leading-5 text-on-surface-variant">{sub}</span>
      </span>
      <span className="font-bold text-right">{value}</span>
    </div>
  )
}

function DemoModeBanner({ demoMode, onToggle }) {
  const { t } = useTranslation("bumbim")
  return (
    <div className={`flex flex-wrap items-center justify-between gap-x-5 gap-y-1 pb-3 border-b border-line ${demoMode ? "bg-surface-container-low px-4 pt-3" : ""}`}>
      <p>
        <b>{demoMode ? t("demoBanner.viewingDemoData") : t("demoBanner.realData")}</b>
        {demoMode && <span className="ml-2 text-sm text-on-surface-variant">{t("demoBanner.demoNote")}</span>}
      </p>
      <button type="button" onClick={onToggle} className="link">
        {demoMode ? t("demoBanner.viewRealData") : t("demoBanner.viewDemoData")}
      </button>
    </div>
  )
}

// baseline이 최소 2시간대 이상 신뢰 가능(sample_count>=3)해야 그래프를 그릴 의미가
// 있다고 판단 — 그 전엔 기존 "데이터 수집 중" 문구를 그대로 유지한다.
function hasEnoughRealHistory(hours) {
  return hours && hours.filter((h) => h.baselineSpeed != null).length >= 2
}

function HistoryCard({ focalSpot, demoMode }) {
  const { t } = useTranslation("bumbim")
  const [realHistory, setRealHistory] = useState(null)

  useEffect(() => {
    if (demoMode || !focalSpot) {
      setRealHistory(null)
      return
    }
    fetchTrafficHistory(focalSpot.lat, focalSpot.lng)
      .then(setRealHistory)
      .catch(() => setRealHistory(null))
  }, [demoMode, focalSpot])

  const demoCurve = demoMode && focalSpot ? demoHistoryCurveFor(focalSpot) : null
  const showReal = !demoMode && hasEnoughRealHistory(realHistory)

  return (
    <div>
      <h2 className="section-title mb-4">{t("historyTitle")}</h2>
      {demoCurve ? (
        <HistoryChart curve={demoCurve} />
      ) : showReal ? (
        <RealHistoryChart hours={realHistory} />
      ) : (
        <p className="px-6 py-10 bg-surface-container-low text-[15px]">{t("collectingHistory")}</p>
      )}
      <p className="mt-2 text-sm text-on-surface-variant">
        {t("historyFooter", { demoSuffix: demoCurve ? t("demoSuffix") : "" })}
      </p>
    </div>
  )
}

// 두 그래프가 같이 쓰는 틀: 눈금·지금 시각·범례. 선은 0~100 좌표의 svg로 늘여 그리고,
// 글자는 찌그러지지 않게 HTML로 따로 얹는다.
function ChartFrame({ lastHour, yTicks, solidLegend, dashedLegend, children }) {
  const { t } = useTranslation("bumbim")
  const nowX = (new Date().getHours() / lastHour) * 100
  const top = yTicks[yTicks.length - 1]
  return (
    <div>
      <div className="relative h-[190px] ml-8 mr-3 mt-8 mb-8 text-[13px] text-on-surface-variant">
        {yTicks.map((v) => (
          <div key={v} className="absolute inset-x-0 border-t border-line" style={{ bottom: `${(v / top) * 100}%` }}>
            <span className="absolute right-full mr-2 -translate-y-1/2 whitespace-nowrap">{v}</span>
          </div>
        ))}
        {[0, 6, 12, 18, lastHour].map((h) => (
          <span key={h} className="absolute top-full mt-1.5 -translate-x-1/2 whitespace-nowrap" style={{ left: `${(h / lastHour) * 100}%` }}>
            {t("hourSuffix", { hour: h })}
          </span>
        ))}
        <div className="absolute inset-y-0 border-l border-on-surface-variant" style={{ left: `${nowX}%` }}>
          <span className="absolute bottom-full -translate-x-1/2 whitespace-nowrap font-bold text-on-surface">{t("nowLabel")}</span>
        </div>
        <svg className="absolute inset-0 w-full h-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
          {children}
        </svg>
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        <span className="flex items-center gap-2">
          <span className="w-5 border-t-[3px] border-primary" /> {solidLegend}
        </span>
        <span className="flex items-center gap-2">
          <span className="w-5 border-t-2 border-dashed border-on-surface-variant" /> {dashedLegend}
        </span>
      </div>
    </div>
  )
}

function ChartLine({ points, dashed }) {
  return (
    <polyline
      fill="none"
      points={points}
      vectorEffect="non-scaling-stroke"
      className={dashed ? "stroke-on-surface-variant" : "stroke-primary"}
      strokeWidth={dashed ? 2 : 3}
      strokeDasharray={dashed ? "5 4" : undefined}
    />
  )
}

// 실측 그래프는 데모(0~100 혼잡 지수)와 달리 km/h 원본 속도 두 줄을 그대로 겹쳐 보여준다 —
// baseline을 그 자신과 비교한 지수는 의미가 없어서(항상 100%가 됨), 두 속도 차이 자체를
// 눈으로 보여주는 쪽이 더 정직하다. 관측 없는 시간대는 null이라 선을 끊어 그려야 해서
// 구간(segment)별로 나눠 폴리라인을 여러 개 그린다.
function RealHistoryChart({ hours }) {
  const { t } = useTranslation("bumbim")
  const speeds = hours.flatMap((h) => [h.currentSpeed, h.baselineSpeed]).filter((v) => v != null)
  const maxSpeed = Math.ceil(Math.max(...speeds, 10) / 10) * 10
  const x = (h) => (h / 23) * 100
  const y = (v) => 100 - (v / maxSpeed) * 100

  function segmentsFor(key) {
    const segments = []
    let current = []
    hours.forEach((h, i) => {
      const v = h[key]
      if (v == null) {
        if (current.length > 1) segments.push(current)
        current = []
      } else {
        current.push(`${x(i)},${y(v)}`)
      }
    })
    if (current.length > 1) segments.push(current)
    return segments
  }

  return (
    <ChartFrame
      lastHour={23}
      yTicks={[0, 0.25, 0.5, 0.75, 1].map((f) => maxSpeed * f)}
      solidLegend={t("actualSpeedLegend")}
      dashedLegend={t("baselineSpeedLegend")}
    >
      {segmentsFor("baselineSpeed").map((seg, i) => (
        <ChartLine key={`b${i}`} points={seg.join(" ")} dashed />
      ))}
      {segmentsFor("currentSpeed").map((seg, i) => (
        <ChartLine key={`a${i}`} points={seg.join(" ")} />
      ))}
    </ChartFrame>
  )
}

function HistoryChart({ curve }) {
  const { t } = useTranslation("bumbim")
  const toPoints = (values) => curve.hours.map((h, i) => `${(h / 24) * 100},${100 - values[i]}`).join(" ")

  return (
    <ChartFrame lastHour={24} yTicks={[0, 25, 50, 75, 100]} solidLegend={t("actualDemoLegend")} dashedLegend={t("baselineDemoLegend")}>
      <ChartLine points={toPoints(curve.baseline)} dashed />
      <ChartLine points={toPoints(curve.actual)} />
    </ChartFrame>
  )
}

const BUSAN_CENTER = { lat: 35.1796, lng: 129.0756 }

function MapPanel({ spots, spotEnvs, focalSpot, onSelect }) {
  const { t } = useTranslation("bumbim")
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const overlaysRef = useRef([])
  const { kakao, error } = useKakaoMap()

  const withCoords = spots.filter((s) => spotEnvs[s.id] && congestionOf(spotEnvs[s.id]) != null)

  // 지도 인스턴스는 딱 한 번만 생성 — 리마운트 없이 이후엔 마커만 다시 그린다.
  useEffect(() => {
    if (!kakao || !containerRef.current || mapRef.current) return
    mapRef.current = new kakao.maps.Map(containerRef.current, {
      center: new kakao.maps.LatLng(BUSAN_CENTER.lat, BUSAN_CENTER.lng),
      level: 6,
    })
  }, [kakao])

  // 좌측 패널 열림/닫힘 등으로 컨테이너 너비가 바뀔 때 카카오맵이 자동으로 못 알아채서
  // relayout()을 직접 호출해야 한다(KakaoMap.jsx와 동일한 이유).
  useEffect(() => {
    if (!containerRef.current) return
    const observer = new ResizeObserver(() => mapRef.current?.relayout())
    observer.observe(containerRef.current)
    return () => observer.disconnect()
  }, [kakao])

  useEffect(() => {
    if (!kakao || !mapRef.current) return
    overlaysRef.current.forEach((o) => o.setMap(null))
    overlaysRef.current = []
    if (withCoords.length === 0) return

    const bounds = new kakao.maps.LatLngBounds()
    withCoords.forEach((s) => {
      const tier = trafficTier(congestionOf(spotEnvs[s.id]))
      const isFocal = s.id === focalSpot?.id
      const content = document.createElement("div")
      content.className = `${tier.bg} rounded-full border-2 border-white cursor-pointer hover:scale-110 transition-transform ${
        isFocal ? "w-8 h-8 ring-2 ring-primary" : "w-5 h-5"
      }`
      content.title = `${s.name} · ${t(`trafficTier.label.${tier.key}`)}`
      content.addEventListener("click", () => onSelect(s.id))

      const position = new kakao.maps.LatLng(s.lat, s.lng)
      const overlay = new kakao.maps.CustomOverlay({ map: mapRef.current, position, content, yAnchor: 0.5 })
      overlaysRef.current.push(overlay)
      bounds.extend(position)
    })
    mapRef.current.setBounds(bounds)
  }, [kakao, withCoords, spotEnvs, focalSpot, onSelect, t])

  return (
    <div>
      <div className="relative h-[226px] overflow-hidden bg-surface-container">
        <div ref={containerRef} className="absolute inset-0" />
        {(error || withCoords.length === 0) && (
          <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-on-surface-variant bg-surface-container">
            {error || t("noMapData")}
          </p>
        )}
      </div>
      <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1">
        {TRAFFIC_TIERS.map((tier) => (
          <TierLabel key={tier.key} tier={tier} />
        ))}
      </div>
    </div>
  )
}

function ChoiceList({ spots, spotEnvs, focalSpotId, onSelect }) {
  const { t } = useTranslation("bumbim")
  const rows = spots
    .map((s) => ({ spot: s, congestion: congestionOf(spotEnvs[s.id]) }))
    .sort((a, b) => (b.congestion ?? -1) - (a.congestion ?? -1))

  return (
    <div>
      <h2 className="section-title mb-1.5">{t("choiceListTitle")}</h2>
      <ul>
        {rows.map(({ spot, congestion }) => {
          const tier = trafficTier(congestion)
          return (
            <li key={spot.id} className="border-b border-line">
              <button
                type="button"
                onClick={() => onSelect(spot.id)}
                className={`w-full flex items-center justify-between gap-3 py-2.5 text-left hover:text-primary transition-colors ${
                  spot.id === focalSpotId ? "font-bold text-primary" : ""
                }`}
              >
                <span className="truncate">{spot.name}</span>
                {tier ? <TierLabel tier={tier} /> : <span className="text-sm text-on-surface-variant whitespace-nowrap">{t("collecting")}</span>}
              </button>
            </li>
          )
        })}
        {rows.length === 0 && <li className="py-2 text-sm text-on-surface-variant">{t("loadingDistrictSpots")}</li>}
      </ul>
    </div>
  )
}

function RecommendationCards({ spots, spotEnvs, onSelect }) {
  const { t } = useTranslation("bumbim")
  const withData = spots
    .map((s) => ({ spot: s, congestion: congestionOf(spotEnvs[s.id]) }))
    .filter((r) => r.congestion != null)
    .sort((a, b) => a.congestion - b.congestion)

  if (withData.length < 2) return null

  const best = withData[0]
  const worst = withData[withData.length - 1]
  const mid = withData[Math.floor(withData.length / 2)]
  const picks = [
    { ...best, badgeKey: "goodNow" },
    ...(mid !== best && mid !== worst ? [{ ...mid, badgeKey: "moderate" }] : []),
    { ...worst, badgeKey: "avoidPeak" },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-3">
      {picks.map(({ spot, congestion, badgeKey }) => (
        <button key={spot.id} type="button" onClick={() => onSelect(spot.id)} className="group border-t-[3px] border-primary pt-3 text-left">
          <span className="block font-bold text-primary">{t(`badge.${badgeKey}`)}</span>
          <span className="block text-lg font-bold group-hover:text-primary transition-colors">{spot.name}</span>
          <span className="flex items-center gap-2 text-sm text-on-surface-variant">
            <TierLabel tier={trafficTier(congestion)} />
            {t("congestionIndexValue", { value: congestion })}
          </span>
        </button>
      ))}
    </div>
  )
}

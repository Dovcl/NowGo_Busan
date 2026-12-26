import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { fetchTopPlaces } from "../services/placesService"
import { fetchEnvironment } from "../services/environmentService"
import Photo from "../components/Photo"
import ScoreLabel from "../components/ScoreLabel"
import haeundae from "../assets/haeundae.webp"
import { STATUS, scoreToStatus, pmGradeToStatus, uvToLevel, ripLevelToStatus } from "../lib/status"
import { weatherCondition } from "../lib/weather"
import { RIP_BEACHES } from "../lib/ripBeaches"

// 부산시청 좌표 — 홈 화면 "지금 부산 날씨"는 관광지 하나가 아니라 도시 전체 요약이라
// 대표 지점 하나를 기준으로 조회한다(대기질은 이 근처 최근접 측정소로 매칭됨).
const BUSAN_CITY_HALL = { lat: 35.1796, lng: 129.0756 }

// "주변 도로 혼잡" 카드에서 고를 수 있는 대표 지점(이름은 home.json의 crowdSpots.*)
const CROWD_SPOTS = [
  { key: "cityHall", ...BUSAN_CITY_HALL },
  { key: "haeundae", lat: 35.1587, lng: 129.1604 },
  { key: "gwangalli", lat: 35.1532, lng: 129.1187 },
  { key: "seomyeon", lat: 35.1579, lng: 129.0595 },
  { key: "busanStation", lat: 35.115, lng: 129.0403 },
  { key: "nampo", lat: 35.0966, lng: 129.0306 },
]

// 선택한 지점의 환경 데이터 조회 — 응답에 지점을 같이 저장해, 지점을 바꾸면 이전 지점 값은 안 보이게 한다
function useSpotEnv(spot) {
  const [res, setRes] = useState(null)
  useEffect(() => {
    let stale = false // 지점을 바꾼 뒤 늦게 도착한 이전 응답이 덮어쓰지 않도록
    fetchEnvironment(spot.lat, spot.lng).then((env) => !stale && setRes({ spot, env }))
    return () => { stale = true }
  }, [spot])
  return res?.spot === spot ? res.env : null
}

// 혼잡도 s_traffic(1=원활, 0=정체) -> 카드 표시용 단계·신호등 (PlaceDetail 주변 혼잡도와 같은 경계값)
function crowdLevel(traffic) {
  if (!traffic || traffic.status === "data_collecting") return null
  const congestion = 1 - (traffic.sTraffic || 0)
  if (congestion < 0.33) return { key: "low", status: "safe" }
  return congestion < 0.67 ? { key: "moderate", status: "caution" } : { key: "high", status: "danger" }
}

function fmt(value, unit = "") {
  return value != null ? `${value}${unit}` : "-"
}

export default function Home() {
  const { t } = useTranslation("home")
  const { t: tCommon } = useTranslation("common")
  const navigate = useNavigate()
  const [environment, setEnvironment] = useState(null)
  const [ripKey, setRipKey] = useState(RIP_BEACHES[0].key)
  const [crowdKey, setCrowdKey] = useState(CROWD_SPOTS[0].key)
  const ripEnv = useSpotEnv(RIP_BEACHES.find((b) => b.key === ripKey))
  const crowdEnv = useSpotEnv(CROWD_SPOTS.find((c) => c.key === crowdKey))
  const [places, setPlaces] = useState([])
  const [searchInput, setSearchInput] = useState("")

  function handleSearch(e) {
    e.preventDefault()
    const q = searchInput.trim()
    if (q) navigate(`/search?q=${encodeURIComponent(q)}`)
  }

  useEffect(() => {
    fetchTopPlaces().then(setPlaces)
    fetchEnvironment(BUSAN_CITY_HALL.lat, BUSAN_CITY_HALL.lng).then(setEnvironment)
  }, [])

  return (
    <div className="h-full overflow-y-auto pb-10 lg:pb-16">
      {/* Hero — 사진의 하늘 자리에 제목과 검색창을 둔다 */}
      <section className="relative h-[470px] lg:h-[640px]">
        <img className="w-full h-full object-cover object-[92%_50%] lg:object-[50%_40%]" src={haeundae} alt="" />
        <div className="absolute inset-x-5 top-7 md:left-auto md:right-10 md:w-[440px] lg:right-16 lg:top-[72px] xl:w-[500px] text-white">
          <h1 className="font-heading text-balance text-[42px] leading-[54px] lg:text-[60px] lg:leading-[76px] tracking-[-0.03em]">{t("heroTitle")}</h1>
          <p className="mt-3.5 mb-6 text-[15px] lg:text-[17px]">
            {t("heroSubtitleLine1")}
            <br />
            {t("heroSubtitleLine2")}
          </p>
          <form onSubmit={handleSearch} className="flex items-center h-12 bg-surface text-on-surface p-0.5">
            <span className="material-symbols-outlined text-[20px] text-on-surface-variant mx-2.5">search</span>
            <input
              className="flex-1 min-w-0 h-full bg-transparent outline-none text-[15px] text-ellipsis placeholder:text-on-surface-variant"
              placeholder={t("searchPlaceholder")}
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <button type="submit" className="h-full px-4 lg:px-5 bg-primary hover:bg-primary-dark text-on-primary text-[15px] font-bold whitespace-nowrap transition-colors">
              {tCommon("actions.search")}
            </button>
          </form>
        </div>
      </section>

      {/* 지금 부산 상태 */}
      {environment && (() => {
        const condition = weatherCondition(environment.weather?.sky, environment.weather?.precipitationType)
        const pmGrade = Math.max(environment.airQuality?.pm10Grade ?? 0, environment.airQuality?.pm25Grade ?? 0) || null
        const uv = uvToLevel(environment.uvIndex)
        // 비시즌(10~5월)엔 API 자체가 값을 안 줘서 rip가 null일 수 있음 — 그때는
        // 색상 없이 "정보 없음"으로 표시(멀쩡한 status를 억지로 끼워맞추지 않음).
        const rip = ripEnv?.ripCurrent
        const traffic = crowdEnv?.trafficCongestion
        const crowd = crowdLevel(traffic)

        return (
          <section className="grid grid-cols-1 lg:grid-cols-3 xl:grid-cols-[1fr_1fr_1fr_1fr_1.25fr] lg:gap-x-5 lg:gap-y-6 px-5 py-2 lg:px-16 lg:py-7 bg-surface-container-low">
            <Condition
              label={t("weatherLabel")}
              value={`${fmt(environment.weather?.temperature, "°C")} ${tCommon(`weatherCondition.${condition.textKey}`)}`}
              details={[
                t("feelsLike", { value: fmt(environment.weather?.feelsLike, "°C") }),
                t("windSpeed", { value: fmt(environment.weather?.windSpeed, "m/s") }),
                t("humidity", { value: fmt(environment.weather?.humidity, "%") }),
              ]}
            />
            <Condition
              label={`${t("airQualityLabel")} ${t("busanAverage")}`}
              status={pmGradeToStatus(pmGrade)}
              value={pmGrade != null ? tCommon(`pmGrade.${pmGrade}`) : "-"}
              details={[
                t("pm25", { value: environment.airQuality?.pm25 }),
                t("pm10", { value: environment.airQuality?.pm10 }),
                t("o3", { value: environment.airQuality?.o3 }),
              ]}
            />
            <Condition
              label={t("uvLabel")}
              status={uv.status}
              value={tCommon(`uvLevel.${uv.levelKey}`)}
              details={[`UV ${fmt(environment.uvIndex)}`, t("sunscreenTip")]}
            />
            <Condition
              label={t("ripLabel")}
              select={<SpotSelect value={ripKey} keys={RIP_BEACHES.map((b) => b.key)} name={(k) => t(`beaches.${k}`)} onChange={setRipKey} />}
              status={rip && ripLevelToStatus(rip.riskLevel)}
              value={rip ? tCommon(`ripLevel.${rip.riskLevel}`) : t("noInfo")}
              details={[rip ? t("waveInfo", { height: rip.waveHeight, temp: rip.waterTemp ?? "-" }) : t("seasonOnly")]}
            />
            <Condition
              label={t("crowdLabel")}
              select={<SpotSelect value={crowdKey} keys={CROWD_SPOTS.map((c) => c.key)} name={(k) => t(`crowdSpots.${k}`)} onChange={setCrowdKey} />}
              status={crowd?.status}
              value={crowd ? t(`crowdLevel.${crowd.key}`) : traffic ? t("crowdCollecting") : t("noInfo")}
              details={
                traffic?.currentSpeed != null
                  ? [t("currentSpeed", { value: traffic.currentSpeed.toFixed(0) }), t("baselineSpeed", { value: traffic.baselineSpeed?.toFixed(0) ?? "-" })]
                  : []
              }
            />
          </section>
        )
      })()}

      {/* TOP 10 */}
      <section className="mt-9 lg:mt-14">
        <div className="flex justify-between items-center gap-4 px-5 lg:px-16 mb-5">
          <h2 className="section-title">{t("top10Title")}</h2>
          <Link to="/ranking" className="link shrink-0">
            {t("viewAllRanking")}
            <span className="material-symbols-outlined text-[18px]">chevron_right</span>
          </Link>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-1 gap-y-7 lg:gap-x-2 lg:gap-y-9 lg:pl-16">
          {places.map((place, index) => (
            <TopPlace key={place.id} place={place} index={index} />
          ))}
        </div>
        <p className="px-5 lg:px-16 mt-6 text-sm text-on-surface-variant">{tCommon("photoCredit")}</p>
      </section>
    </div>
  )
}

// TOP 10 사진 벽에서 넓게 놓는 칸 — 1위는 가장 크게, 6·9·10위는 두 칸 폭(데스크톱 4칸 기준으로 빈자리가 없음)
const WIDE_CELL = {
  0: "col-span-2 lg:row-span-2",
  5: "lg:col-span-2",
  8: "lg:col-span-2",
  9: "col-span-2",
}

function TopPlace({ place, index }) {
  const first = index === 0
  return (
    <Link to={`/place/${place.id}`} className={`group min-w-0 ${WIDE_CELL[index] ?? ""}`}>
      <Photo src={place.image} alt={place.name} className={`w-full ${first ? "h-[280px] lg:h-[488px]" : "h-[150px] lg:h-[200px]"}`} />
      <div className="flex flex-wrap xl:flex-nowrap items-start gap-x-2 gap-y-0.5 pt-2.5 pl-2.5 pr-3 lg:pl-0">
        <span className="w-[26px] shrink-0 font-heading text-[22px] leading-[26px] text-primary">{place.rank}</span>
        <div className="flex-1 min-w-[96px]">
          <h3 className={`group-hover:text-primary transition-colors ${first ? "font-heading font-normal text-2xl leading-[34px]" : "text-[15px] leading-[22px] font-medium"}`}>
            {place.name}
          </h3>
          <p className="text-sm text-on-surface-variant">{place.category}</p>
        </div>
        <ScoreLabel score={place.score} status={place.status ?? scoreToStatus(place.score)} className="ml-[34px] xl:ml-0" />
      </div>
    </Link>
  )
}

// 상태 한 칸: 이름(+지점 선택), 상태색 점과 값, 자세한 수치
function Condition({ label, select, status, value, details }) {
  return (
    <div className="min-w-0 py-3.5 lg:py-0 border-b border-line last:border-b-0 lg:border-b-0">
      <div className="flex justify-between items-center gap-2 text-sm min-h-6">
        <span>{label}</span>
        {select}
      </div>
      <p className="flex items-center gap-2 font-heading text-[26px] leading-[38px]">
        {status && <span className={`w-3 h-3 rounded-full shrink-0 ${STATUS[status].bg}`} />}
        {value}
      </p>
      <p className="text-sm text-on-surface-variant">{details.join(", ")}</p>
    </div>
  )
}

// 지점 선택 드롭다운(클릭하면 아래로 목록이 펼쳐짐)
function SpotSelect({ value, keys, name, onChange }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className="min-w-0 bg-transparent text-sm font-bold cursor-pointer">
      {keys.map((k) => (
        <option key={k} value={k}>{name(k)}</option>
      ))}
    </select>
  )
}
